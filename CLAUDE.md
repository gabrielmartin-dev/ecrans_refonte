# CLAUDE.md - Refonte lesecranspastoutletemps.fr

Lis **README.md** et les consignes du projet au début de chaque session. `project.md` et `workflow.md` ne sont pas présents dans ce checkout.

## Résumé du projet

Refonte from scratch de `lesecranspastoutletemps.fr` (Wix → Astro + Tailwind CSS).
Objectif : SEO + perf + UX.

Site vitrine 6 pages pour un duo de théâtre participatif (Béatrice & Samy, Marseille) sur la thématique des écrans chez les enfants.

## Stack

Astro + Tailwind CSS + TypeScript strict. Pas de React/Next/Vue. Pas de CMS.

## Décisions techniques arrêtées

- **Hébergeur :** Cloudflare Workers (auto-deploy sur push `main` via GitHub Actions + wrangler)
- **URL de staging :** `ecransrefonte.pages.dev`
- **Formulaire contact :** Web3Forms (clé : `587e8bb5-1715-4a5f-87e5-20512bd2566c`)
- **Analytics :** aucun pour l'instant
- **Typos :** Raleway + Nunito, hébergées localement via `@fontsource-variable` (plus de Google Fonts)
- **Accent couleur :** `#F8E71C` (jaune), texte `#1C1C1C`
- **Favicon :** hors scope pour l'instant

## Arborescence (toutes les pages existent)

`/` · `/spectacle-6-9-ans` · `/spectacle-9-12-ans` · `/projet-realisations` · `/contact` · `/a-propos` · `/mentions-legales`

## État d'avancement

| Phase | Statut | Notes |
|---|---|---|
| P0 Préparation | ✅ | Assets récupérés, tokens partiels |
| P1 Scaffolding | ✅ | Astro 5, Tailwind, SEO.astro, Layout.astro |
| P2 Header/Footer/CTA | ✅ | Nav mobile, skip-link, focus-visible |
| P3 Page d'accueil | ✅ | Toutes sections + JSON-LD |
| P4 Pages secondaires | ✅ | Toutes pages + FAQ + formulaire + JSON-LD |
| P5 SEO final | ✅ | Canonical, OG, sitemap, a11y |
| P6 Déploiement | ✅ | Workers + DNS configuré, nameservers OVH→Cloudflare migrés, DNSSEC désactivé, SSL Full actif, Always Use HTTPS ON, apex + www attachés au Worker |
| Audit post-P6 | ✅ | Bug photo Samy corrigé, nav enrichie, section structures ajoutée sur la home, commentaires `À VALIDER` purgés du HTML servi |
| Polish contenu | ✅ | Tirets LLM supprimés, bulles témoignages simplifiées, fusion sections projet-realisations, suppression comités d'entreprise, répétitions "48h" allégées |
| Audit SEO 2026-08 | ✅ | Correction de régressions introduites par les commits SEO `ac5e120`→`47ac91f` : couche AVIF supprimée, contenu inventé purgé de `/contact`, sitemaps unifiés, schema nettoyé. Détail ci-dessous. |

## Actions en attente (bloquants Gabriel/Béatrice)

- [x] **Gabriel** : bascule domaine OVH → Cloudflare (nameservers + DNSSEC désactivé + apex/www attachés) - ~~fait 2026-05-11~~
- [x] **Gabriel** : fournir le code `google-site-verification` (Search Console) → décommenté dans `Layout.astro`
- [ ] **Gabriel** : décider analytics (Plausible / Umami / rien)
- [ ] **Béatrice** : valider les synopses des spectacles
- [ ] **Béatrice** : enrichir les bios dans `/a-propos`
- [ ] **Gabriel/Béatrice** : portraits HD (Wix ne sert que des thumbnails ~60px)

## Ce qui reste à coder (P6)

- [x] `README.md` - comment éditer le contenu, ajouter une image, déployer
- [x] GitHub Actions CI - build + check liens cassés
- [x] Lightbox `/projet-realisations` : vraie modale dans `Gallery.astro` (`role="dialog"`, focus trap, Escape, restauration du focus). Plus aucun `:target` dans le code - ~~fait `df40123`~~
- [x] Galerie : vignettes servies en copies réduites (480/960 px, `srcset`) générées au build par `src/lib/images.mjs`, sans recadrage. La lightbox affiche toujours le fichier d'origine. Reste à faire avec l'accord de Béatrice : réduire les originaux eux-mêmes (`gallery-05.webp` = 4032x3024).

## Acquis de l'audit SEO 2026-08 (ne pas réintroduire)

Les commits `ac5e120`→`47ac91f` avaient introduit des régressions. Corrigées, mais
les pièges sont faciles à refaire :

- **Pas de couche AVIF.** Le script transcodait les WebP *déjà compressés*, donc
  doublement dégradés et systématiquement plus lourds (37/37 images, ex. deco-02
  268 Ko vs 52 Ko). Comme `<source type="image/avif">` passait en premier, c'est la
  version lourde qui était servie. Toute nouvelle couche AVIF doit partir des
  originaux et être comparée fichier par fichier au WebP avant d'être commitée.
- **Un seul sitemap** : `/sitemap.xml`, construit par `scripts/sitemap.mjs` et la route statique Astro. `robots.txt`, `public/_headers` et `indexnow.yml` restent alignés dessus. Les anciennes URL de sitemap redirigent vers ce chemin.
- **Une page en `noindex` ne va jamais dans le sitemap** : la découverte exclut les pages d’erreur et les pages déclarant littéralement `noindex` ou `noindex={true}`, dont les mentions légales.
- **Pas de `FAQPage` sans FAQ visible** dans le HTML rendu : les guidelines Google
  l'interdisent (risque d'action manuelle). La home en avait une fantôme depuis P5.
- **La clé IndexNow est publique par conception** (le protocole exige qu'elle soit
  lisible à `/indexnow.txt`). Elle vit en clair dans `public/indexnow.txt` et
  `.github/workflows/indexnow.yml`, pas dans un secret GitHub. Le workflow échoue si
  les deux divergent.
- **`PerformingGroup` n'accepte pas `openingHoursSpecification`** (propriété de
  `LocalBusiness`/`Place`). Schema unique et partagé dans `src/lib/schema.ts`.
- **Vidéo YouTube de l'accueil = vignette + clic** (`youtube-nocookie`). Ne pas remettre d'`<iframe>` YouTube au chargement : ≈1 Mo de JS et 4 cookies tiers, Best Practices à 73. `tests/verify-build.mjs` le vérifie.
- **Node 22 partout** dans les workflows (requis par wrangler ^4.90).
- **Aucun chiffre, prix, durée ou témoignage inventé.** L'audit a dû purger de
  `/contact` un prix « à partir de 150€ », une durée « 45 min » contredisant les
  30+30 min du reste du site, et deux faux témoignages. Voir la règle ci-dessous.

## Règles absolues

- Consulter les skills disponibles avant chaque phase (frontend-design, SEO, etc.)
- Commits en français, préfixés par la phase : `[P0]`, `[P1]`, etc.
- Pas de lorem ipsum. Si contenu manquant : `<!-- CONTENU MANQUANT : description -->`
- **Ne jamais inventer de contenu factuel** : ni chiffre, ni prix, ni durée, ni
  témoignage, ni partenaire, ni caution institutionnelle. Réutiliser une formulation
  déjà validée ailleurs sur le site, ou laisser un `<!-- CONTENU MANQUANT -->`.
  Les faux avis sont par ailleurs sanctionnés par la DGCCRF.
- Ne jamais démarrer une nouvelle phase sans validation explicite de Gabriel
- Lighthouse cibles : Perf ≥95, SEO 100, A11y ≥95, LCP <1.5s
- Réponses courtes et orientées action
