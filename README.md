comment démarrer le projet ?

1. installer node, docker
2. `npm install` # installer les dépendances
3. `cp .env.example .env` # créer un .env
4. `npm run db:start` # démarrer la db
5. `npm run db:push` # initialiser la db avec le schéma drizzle
6. `npm run dev` # initialiser le serveur de développement vite

## Poumon-Filtre urbain (défi Ctrl+Alt+Lab)

La vignette 3D en haut à droite de chaque page vient du paquet `poumon-filtre-urbain` (fichier `vendor/poumon-filtre-urbain-1.0.1.tgz`, installé par `npm install`). Un clic ouvre l'expérience 3D sur `/poumon-filtre`, dont le bouton « ← Site du musée » ramène à la page d'origine.

- vignette : `src/routes/+layout.svelte` (`monterVignette`)
- expérience : `src/routes/poumon-filtre/+server.ts` (sert le HTML du paquet)

Mettre à jour : remplacer le `.tgz` dans `vendor/` par la nouvelle version, puis `npm install -D ./vendor/poumon-filtre-urbain-<version>.tgz`.
