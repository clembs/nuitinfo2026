import { sql } from 'drizzle-orm';

import type { inventions } from './schema';

/** Nombre de caractères du contenu envoyés pour l'extrait d'une carte (coupé visuellement en CSS). */
const LONGUEUR_EXTRAIT = 300;

/**
 * Colonnes et relations nécessaires pour afficher une invention dans une liste :
 * un extrait du contenu plutôt que le texte complet.
 */
export const resumeInvention = {
  columns: { id: true, slug: true, titre: true, imageUrl: true },
  extras: {
    extrait: (table: typeof inventions) => sql<string>`left(${table.contenu}, ${LONGUEUR_EXTRAIT})`,
  },
  with: { annee: { columns: { annees: true } } },
  orderBy: { dateCreation: 'asc' },
} as const;
