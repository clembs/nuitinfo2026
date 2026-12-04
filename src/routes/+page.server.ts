import { db } from '#lib/server/db/index.js';
import { resumeInvention } from '#lib/server/db/requetes.js';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
  const inventions = await db.query.inventions.findMany(resumeInvention);

  // Regroupe par année ; l'ordre des dates de création est conservé au sein de chaque année
  const parAnnee = new Map<number, typeof inventions>();
  for (const invention of inventions) {
    const annee = Number(invention.annee.annees);
    parAnnee.set(annee, [...(parAnnee.get(annee) ?? []), invention]);
  }

  const groupes = [...parAnnee]
    .map(([annee, inventionsDeLAnnee]) => ({ annee, inventions: inventionsDeLAnnee }))
    .sort((a, b) => a.annee - b.annee);

  return { groupes };
};
