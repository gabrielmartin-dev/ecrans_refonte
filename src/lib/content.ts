/**
 * Contenu factuel partagé entre plusieurs pages.
 * Ne rien ajouter ici qui ne soit pas validé par Béatrice (aucun avis ni ville inventés).
 */

/** Avis repris du site Wix d'origine et de l'analyse de l'Académie d'Aix-Marseille. */
export const testimonials = {
  eleves:
    "Super pièce ! Simple et efficace ! Les élèves ont accroché et ont été réactifs ! Une belle occasion pour se questionner et interroger son rapport aux écrans !",
  familles:
    "Spectacle percutant très bien conçu et adapté à l'âge des enfants, et proche de la vie quotidienne des familles.",
  mairie:
    "Artistes très professionnels. Pièce touchante et pertinente - en lien avec l'EMI & le projet Parcours Petits Explorateurs du Web avec la mairie de Marseille. Les élèves ont adoré et la maitresse aussi ! Merci.",
  academie:
    "Le message véhiculé par le spectacle a été jugé pertinent par la grande majorité des enseignants. Les élèves se sont montrés actifs et réactifs face aux situations rencontrées dans ces scénettes.",
} as const;

/** Villes où le spectacle a déjà été joué (liste validée, non exhaustive). */
export const villesParZone = [
  {
    zone: 'Bouches-du-Rhône (13)',
    villes: [
      'Marseille', 'Aix-en-Provence', 'La Ciotat', 'Aubagne', 'Vitrolles',
      'Martigues', 'Châteauneuf-les-Martigues', 'Allauch', 'Plan-de-Cuques', 'Les Pennes-Mirabeau',
    ],
  },
];

export const villesJouees = villesParZone.flatMap(({ villes }) => villes);
