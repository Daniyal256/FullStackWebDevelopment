#!/usr/bin/env bash
set -euo pipefail
: "${SHOP_IMAGE:?Supply an image reference}"
: "${SHOP_DB_PASSWORD:?Supply the persistent database password}"
export COMPOSE_PROJECT_NAME=shopease
compose() { docker compose -f compose.yaml "$@"; }

# Keep the previous image locally, even if its registry tag moves.
current=$(compose ps -q app)
previous=
if [[ -n "$current" ]]; then
  previous=$(docker inspect --format '{{.Image}}' "$current")
  docker tag "$previous" shopease:rollback
fi

compose pull app
verify() {
  compose up --no-build -d --wait --wait-timeout 120 app &&
    node scripts/smoke.js "http://127.0.0.1:${SHOP_PORT:-3000}"
}
if ! verify; then
  compose ps
  if [[ -n "$previous" ]]; then
    echo 'Restoring previous application image'
    export SHOP_IMAGE=shopease:rollback
    verify
  fi
  exit 1
fi
