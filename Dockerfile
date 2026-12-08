# Étape 1 : build du site avec Bun
FROM oven/bun:latest AS build
WORKDIR /app

COPY package.json bun.lock* ./
RUN bun install

COPY . .

# SvelteKit vérifie que DATABASE_URL existe au build ; la vraie valeur est lue au démarrage
RUN DATABASE_URL=mysql://build@localhost/build bun run build

# Étape 2 : image d'exécution, sans les sources ni les dépendances de dev
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/package.json ./
COPY --from=build /app/build ./build

USER node
EXPOSE 3000
CMD ["node", "build/index.js"]

# Étape migrate : image de build + config drizzle, ne sert qu'au one-shot
FROM build AS migrate
WORKDIR /app
COPY package.json bun.lock* ./
COPY drizzle.config.ts ./
COPY ./src/lib/server/db ./src/lib/server/db
RUN bun install
COPY drizzle ./drizzle
CMD ["bunx", "drizzle-kit", "push", "--force"]
