#!/bin/sh
set -e

# Migrations Prisma au démarrage : DÉSACTIVÉES par défaut.
# La base de prod garde le schéma créé par Django ; les changements de tables sont appliqués à la main
# (voir README, « Mise en production »). RUN_MIGRATIONS=true seulement sur une base neuve ou de test.
if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
  echo "[entrypoint] prisma migrate deploy"
  node --experimental-require-module ./node_modules/prisma/build/index.js migrate deploy
fi

exec "$@"
