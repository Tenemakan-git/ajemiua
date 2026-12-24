# API AJEMIUA — image de production (déployée par Coolify, build pack « Dockerfile »).
# Contexte de build : le dossier Ajemiua-back-nest.

ARG NODE_VERSION=22

# ── 1. Build : dépendances complètes, client Prisma, compilation Nest ────────
FROM node:${NODE_VERSION}-bookworm-slim AS build
WORKDIR /app

# pnpm épinglé sur la version du package.json : plus fiable que corepack en CI.
RUN npm install -g pnpm@10.6.1

COPY package.json pnpm-lock.yaml .npmrc* ./
RUN pnpm install --frozen-lockfile

# pnpm 10 peut ignorer les scripts d'installation : on télécharge explicitement le moteur de migration
# Prisma (Linux) pour que `migrate deploy` n'ait rien à télécharger au démarrage.
RUN for d in node_modules/.pnpm/@prisma+engines@*/node_modules/@prisma/engines; do \
      (cd "$d" && node scripts/postinstall.js); \
    done

COPY . .

# `prisma generate` lit prisma.config.ts, qui exige DATABASE_URL : une valeur factice suffit (aucune connexion).
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" pnpm run db:generate \
  && pnpm run build

# ── 2. Runtime ────────────────────────────────────────────────────────────────
FROM node:${NODE_VERSION}-bookworm-slim AS runtime
WORKDIR /app

ENV NODE_ENV=production \
    PORT=8000

# OpenSSL : Prisma le détecte pour choisir son moteur de migration.
# curl : Coolify lance son healthcheck avec curl à l'intérieur de l'image.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl curl \
  && rm -rf /var/lib/apt/lists/*

# node_modules complet : la CLI Prisma (devDependency) sert à `migrate deploy`.
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/package.json /app/prisma.config.ts ./
COPY --from=build --chown=node:node /app/prisma ./prisma
COPY --chown=node:node docker-entrypoint.sh ./docker-entrypoint.sh

# Documents envoyés (PDF, Word…) : monter un volume persistant sur /app/uploads dans Coolify.
RUN mkdir -p /app/uploads \
  && chown -R node:node /app/uploads \
  && chmod +x /app/docker-entrypoint.sh

USER node
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["node", "dist/main.js"]
