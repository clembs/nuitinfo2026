import { db } from '#lib/server/db/index.js';
import { resumeInvention } from '#lib/server/db/requetes.js';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
  // Une année sans invention affiche une liste vide (et non une 404) :
  // la frise propose toutes les années, même celles qui n'ont encore rien.
  const inventions = await db.query.inventions.findMany({
    ...resumeInvention,
    where: { annee: { annees: String(params.annee) } },
  });

  return { annee: params.annee, inventions };
};
