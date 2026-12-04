-- Structure de la base, équivalente à src/lib/server/db/schema.ts.
-- Exécuté par MySQL au premier démarrage du conteneur, avant seed.sql.

SET NAMES utf8mb4;

CREATE TABLE `annees` (
  `id` int NOT NULL AUTO_INCREMENT,
  `annees` text NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `thematiques` (
  `id` int NOT NULL AUTO_INCREMENT,
  `libelle` text NOT NULL,
  `description` text NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `inventeurs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nom` text NOT NULL,
  `prenom` text NOT NULL,
  `image_url` text NOT NULL,
  `date_naissance` datetime NOT NULL,
  `date_deces` datetime DEFAULT NULL,
  `contenu` text NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `inventions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `slug` text NOT NULL,
  `titre` text NOT NULL,
  `image_url` text NOT NULL,
  `date_creation` datetime NOT NULL,
  `contenu` text NOT NULL,
  `annee_id` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `inventions_annee_id_annees_id_fkey` (`annee_id`),
  CONSTRAINT `inventions_annee_id_annees_id_fkey` FOREIGN KEY (`annee_id`) REFERENCES `annees` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `inventions_inventeurs` (
  `invention_id` int NOT NULL,
  `inventeur_id` int NOT NULL,
  PRIMARY KEY (`inventeur_id`, `invention_id`),
  KEY `inventions_inventeurs_invention_id_inventions_id_fkey` (`invention_id`),
  CONSTRAINT `inventions_inventeurs_inventeur_id_inventeurs_id_fkey` FOREIGN KEY (`inventeur_id`) REFERENCES `inventeurs` (`id`),
  CONSTRAINT `inventions_inventeurs_invention_id_inventions_id_fkey` FOREIGN KEY (`invention_id`) REFERENCES `inventions` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `inventions_thematiques` (
  `invention_id` int NOT NULL,
  `thematique_id` int NOT NULL,
  PRIMARY KEY (`thematique_id`, `invention_id`),
  KEY `inventions_thematiques_invention_id_inventions_id_fkey` (`invention_id`),
  CONSTRAINT `inventions_thematiques_invention_id_inventions_id_fkey` FOREIGN KEY (`invention_id`) REFERENCES `inventions` (`id`),
  CONSTRAINT `inventions_thematiques_thematique_id_thematiques_id_fkey` FOREIGN KEY (`thematique_id`) REFERENCES `thematiques` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
