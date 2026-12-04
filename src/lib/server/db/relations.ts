import { defineRelations } from 'drizzle-orm';
import * as schema from './schema';

export const relations = defineRelations(schema, (r) => ({
  inventions: {
    annee: r.one.annees({
      from: r.inventions.anneeId,
      to: r.annees.id,
      optional: false,
    }),
    inventeurs: r.many.inventeurs({
      from: r.inventions.id.through(r.inventionsInventeurs.inventionId),
      to: r.inventeurs.id.through(r.inventionsInventeurs.inventeurId),
    }),
    thematiques: r.many.thematiques({
      to: r.thematiques.id.through(r.inventionsThematiques.thematiqueId),
      from: r.inventions.id.through(r.inventionsThematiques.inventionId),
    }),
  },
  inventeurs: {
    inventions: r.many.inventions({
      from: r.inventeurs.id.through(r.inventionsInventeurs.inventeurId),
      to: r.inventions.id.through(r.inventionsInventeurs.inventionId),
    }),
  },
  thematiques: {
    inventions: r.many.inventions({
      from: r.thematiques.id.through(r.inventionsThematiques.thematiqueId),
      to: r.inventions.id.through(r.inventionsThematiques.inventionId),
    }),
  },
}));
