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
