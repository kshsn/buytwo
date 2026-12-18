#!/usr/bin/env bash
# Runs ON the server (CI calls it over SSH). Pulls master, installs, migrates, builds, restarts.
set -euo pipefail
cd /var/www/buytwo
set -a; . ./.env; set +a

git fetch --quiet origin master
git merge --ff-only origin/master
npm ci
node node_modules/prisma/build/index.js generate
node node_modules/prisma/build/index.js migrate deploy
npm run build
pm2 startOrReload ecosystem.config.cjs --update-env
pm2 save >/dev/null

# health check: the shop must answer before we call it deployed
for i in 1 2 3 4 5 6 7 8 9 10; do
  if curl -fsS http://127.0.0.1:3130/api/health >/dev/null; then echo "deployed: healthy"; exit 0; fi
  sleep 3
done
echo "deploy finished but the health check failed" >&2
exit 1
