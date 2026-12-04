import { int, text, snakeCase, primaryKey, datetime } from 'drizzle-orm/mysql-core';

export const thematiques = snakeCase.table('thematiques', {
  id: int().primaryKey().autoincrement(),
  libelle: text().notNull(),
  description: text().notNull(),
});

export const annees = snakeCase.table('annees', {
  id: int().primaryKey().autoincrement(),
  annees: text().notNull(),
});

export const inventeurs = snakeCase.table('inventeurs', {
  id: int().primaryKey().autoincrement(),
  nom: text().notNull(),
  prenom: text().notNull(),
  imageUrl: text().notNull(),
  dateNaissance: datetime().notNull(),
  dateDeces: datetime(),
  contenu: text().notNull(),
});

export const inventions = snakeCase.table('inventions', {
  id: int().primaryKey().autoincrement(),
  slug: text().notNull(),
  titre: text().notNull(),
  imageUrl: text().notNull(),
  dateCreation: datetime().notNull(),
  contenu: text().notNull(),
  anneeId: int()
    .notNull()
    .references(() => annees.id),
});

export const inventionsInventeurs = snakeCase.table(
  'inventions_inventeurs',
  {
    inventionId: int()
      .notNull()
      .references(() => inventions.id),
    inventeurId: int()
      .notNull()
      .references(() => inventeurs.id),
  },
  (t) => [primaryKey({ columns: [t.inventeurId, t.inventionId] })],
);

export const inventionsThematiques = snakeCase.table(
  'inventions_thematiques',
  {
    inventionId: int()
      .notNull()
      .references(() => inventions.id),
    thematiqueId: int()
      .notNull()
      .references(() => thematiques.id),
  },
  (t) => [primaryKey({ columns: [t.thematiqueId, t.inventionId] })],
);
