# Étape 1 : build du site avec Node.js
FROM oven/bun:latest AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN bun install --omit=dev

COPY . .
# SvelteKit vérifie que DATABASE_URL existe au build ; la vraie valeur est lue au démarrage
RUN DATABASE_URL=mysql://build@localhost/build bun run build

# Étape 2 : image d'exécution, sans les sources ni les dépendances de dev
# (adapter-node embarque les devDependencies utilisées, comme drizzle-orm et mysql2, dans build/)
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/package.json ./
COPY --from=build /app/build ./build

USER node
EXPOSE 3000
CMD ["node", "build"]
