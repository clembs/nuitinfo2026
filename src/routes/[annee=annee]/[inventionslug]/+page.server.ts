import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.js';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
  // L'année fait partie de l'adresse : une invention demandée avec la mauvaise année est introuvable.
  const invention = await db.query.inventions.findFirst({
    where: {
      slug: params.inventionslug,
      annee: { annees: String(params.annee) },
    },
    with: {
      annee: { columns: { annees: true } },
      inventeurs: { columns: { id: true, nom: true, prenom: true } },
      thematiques: { columns: { id: true, libelle: true } },
    },
  });

  if (!invention) error(404, "Cette invention n'existe pas.");

  return { invention };
};
