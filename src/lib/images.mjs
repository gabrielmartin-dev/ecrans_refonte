import process from 'node:process';
import { existsSync, readdirSync, readFileSync, mkdirSync, renameSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { join, extname, basename } from 'node:path';
import { createHash } from 'node:crypto';

const defaultDirectory = join(process.cwd(), 'public/images');
const generatedDirectory = join(process.cwd(), '.astro/image-variants');
const originals = /\.(jpg|jpeg|png)$/i;
const fingerprint = file => createHash('sha256').update(readFileSync(file)).digest('hex');
/** Widths of the downsized copies offered through `srcset` (never upscaled, never cropped). */
export const responsiveWidths = [480, 960];
const variantName = (stem, width) => `${stem}-${width}w.webp`;
const readResponsive = generated => {
  try { return JSON.parse(readFileSync(join(generated, 'responsive.json'), 'utf8')); } catch { return {}; }
};

/**
 * `srcset` listing the downsized WebP copies plus the full WebP, for any image under /images/.
 * Returns undefined when no smaller copy exists, so callers keep their plain `src`.
 */
export function imageSrcset(src, generated = generatedDirectory) {
  if (!src.startsWith('/images/') || src.includes('?') || src.includes('#')) return undefined;
  const file = basename(src);
  const stem = file.slice(0, -extname(file).length);
  const entry = readResponsive(generated)[stem];
  if (!entry?.variants?.length) return undefined;
  const folder = src.slice(0, src.length - file.length);
  return [
    ...entry.variants.map(width => `${folder}${variantName(stem, width)} ${width}w`),
    `${folder}${stem}.webp ${entry.width}w`,
  ].join(', ');
}

/** Resolve available variants without changing the fallback. */
export function imageSources(src, directory = defaultDirectory, generated = generatedDirectory) {
  if (!src.startsWith('/images/') || src.includes('?') || src.includes('#')) return [];
  const file = basename(src);
  const extension = extname(file).toLowerCase();
  if (!originals.test(file) && extension !== '.webp') return [];
  const formats = extension === '.webp' ? [] : ['webp'];
  return formats.flatMap(format => {
    const variant = file.slice(0, -extension.length) + `.${format}`;
    return existsSync(join(generated, variant)) || existsSync(join(directory, variant))
      ? [{ src: src.slice(0, -extname(src).length) + `.${format}`, type: `image/${format}` }]
      : [];
  });
}

/** Generate WebP from originals and cache conversions by content, never timestamps. */
export async function prepareImages(directory = defaultDirectory, outputDirectory = generatedDirectory) {
  const { default: sharp } = await import('sharp');
  const files = readdirSync(directory).sort();
  const originalFiles = files.filter(file => originals.test(file));
  const stems = originalFiles.map(file => file.slice(0, -extname(file).length));
  if (new Set(stems).size !== stems.length) throw new Error('Several original images share the same filename stem');
  const sources = originalFiles;
  mkdirSync(outputDirectory, { recursive: true });
  const cachePath = join(outputDirectory, 'manifest.json');
  let cache = {};
  try { cache = JSON.parse(readFileSync(cachePath, 'utf8')); } catch { /* No usable cache: regenerate. */ }
  const manifest = {};
  const responsive = {};

  for (const file of sources) {
    const source = join(directory, file);
    const sourceHash = fingerprint(source);
    const extension = extname(file);
    const formats = ['webp'];
    for (const format of formats) {
      const name = file.slice(0, -extension.length) + `.${format}`;
      const output = join(outputDirectory, name);
      const previous = cache[name];
      if (previous?.sourceHash === sourceHash && existsSync(output) && previous.outputHash === fingerprint(output)) {
        manifest[name] = previous;
        continue;
      }
      const temporary = `${output}.tmp`;
      try {
        await sharp(source).toFormat(format, { quality: 85, effort: 4 }).toFile(temporary);
        renameSync(temporary, output);
        manifest[name] = { sourceHash, outputHash: fingerprint(output) };
      } catch (error) {
        rmSync(temporary, { force: true });
        throw new Error(`Image conversion failed: ${file} → ${format}`, { cause: error });
      }
    }
  }
  // Downsized copies: from the original when there is one, otherwise from the published WebP.
  const webpOnly = files.filter(file => extname(file).toLowerCase() === '.webp' && !stems.includes(file.slice(0, -5)));
  for (const file of [...originalFiles, ...webpOnly]) {
    const source = join(directory, file);
    const stem = file.slice(0, -extname(file).length);
    const sourceHash = fingerprint(source);
    let width;
    try { ({ width } = await sharp(source).metadata()); } catch (error) {
      throw new Error(`Image conversion failed: ${file} → metadata`, { cause: error });
    }
    const variants = responsiveWidths.filter(target => width > target * 1.15);
    for (const target of variants) {
      const name = variantName(stem, target);
      const output = join(outputDirectory, name);
      const previous = cache[name];
      if (previous?.sourceHash === sourceHash && existsSync(output) && previous.outputHash === fingerprint(output)) {
        manifest[name] = previous;
        continue;
      }
      const temporary = `${output}.tmp`;
      try {
        await sharp(source).resize({ width: target }).webp({ quality: 82, effort: 4 }).toFile(temporary);
        renameSync(temporary, output);
        manifest[name] = { sourceHash, outputHash: fingerprint(output) };
      } catch (error) {
        rmSync(temporary, { force: true });
        throw new Error(`Image conversion failed: ${file} → ${target}w`, { cause: error });
      }
    }
    responsive[stem] = { width, variants };
  }
  writeFileSync(join(outputDirectory, 'responsive.json'), JSON.stringify(responsive));

  // Removed sources must not leave generated variants available to callers.
  for (const file of readdirSync(outputDirectory)) {
    if (/\.(avif|webp)$/.test(file) && !manifest[file]) rmSync(join(outputDirectory, file));
  }
  writeFileSync(`${cachePath}.tmp`, JSON.stringify(manifest));
  renameSync(`${cachePath}.tmp`, cachePath);
}

/** Publish the exact derivatives verified during preparation, leaving sources untouched. */
export function publishImages(outputDirectory = join(process.cwd(), 'dist/images'), generated = generatedDirectory) {
  const manifest = JSON.parse(readFileSync(join(generated, 'manifest.json'), 'utf8'));
  mkdirSync(outputDirectory, { recursive: true });
  for (const [file, entry] of Object.entries(manifest)) {
    const source = join(generated, file);
    if (fingerprint(source) !== entry.outputHash) throw new Error(`Generated image changed before publication: ${file}`);
    copyFileSync(source, join(outputDirectory, file));
  }
}
