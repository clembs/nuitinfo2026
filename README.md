comment démarrer le projet ?

1. installer node, docker
2. `npm install` # installer les dépendances
3. `cp .env.example .env` # créer un .env
4. `npm run db:start` # démarrer la db
5. `npm run db:push` # initialiser la db avec le schéma drizzle
6. `npm run dev` # initialiser le serveur de développement vite

## Poumon-Filtre urbain (défi Ctrl+Alt+Lab)

La vignette 3D en haut à droite de chaque page vient du paquet npm [`poumon-filtre-urbain`](https://www.npmjs.com/package/poumon-filtre-urbain), installé par `npm install`. Un clic ouvre l'expérience 3D sur `/poumon-filtre`, dont le bouton « ← Site du musée » ramène à la page d'origine.

- vignette : `src/routes/+layout.svelte` (`monterVignette`)
- expérience : `src/routes/poumon-filtre/+server.ts` (sert le HTML du paquet)

Mettre à jour : `npm install -D poumon-filtre-urbain@latest` (puis `bun install`).
