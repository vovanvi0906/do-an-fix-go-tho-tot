#!/usr/bin/env bash
set -euo pipefail
source "$(dirname -- "$0")/common.sh"
case "${1:-}" in
  build)
    "$ROOT/scripts/production/preflight.sh"
    [[ -z $(git -C "$ROOT" status --porcelain) ]] || { echo 'STOP: release requires a clean, reviewed checkout.' >&2; exit 1; }
    configured=$(compose config --format json | python3 -c 'import json,sys; print(json.load(sys.stdin)["services"]["backend"]["image"].split(":")[-1])')
    [[ $configured = "$(git -C "$ROOT" rev-parse HEAD)" ]] || { echo 'STOP: RELEASE_ID must match full checkout SHA.' >&2; exit 1; }
    compose build backend
    compose build ai-service
    ;;
  dependencies) compose up -d --wait postgres redis ;;
  migrate-reviewed)
    # The operator reviews migrations and authorizes this command separately.
    "$ROOT/scripts/production/backup.sh"
    compose run --rm --no-deps backend npx --no-install prisma migrate deploy --schema prisma-production/schema.prisma
    compose run --rm --no-deps backend npx --no-install prisma migrate status --schema prisma-production/schema.prisma
    ;;
  adopt-baseline-reviewed)
    "$ROOT/scripts/production/backup.sh"
    compose run --rm --no-deps backend node scripts/production/adopt-baseline.cjs --approve-history-archive --schema prisma-production/schema.prisma
    ;;
  restore-legacy-history-reviewed)
    "$ROOT/scripts/production/backup.sh"
    compose run --rm --no-deps backend node scripts/production/adopt-baseline.cjs --restore-legacy-history-reviewed --schema prisma-production/schema.prisma
    ;;
  start)
    compose up -d --wait --wait-timeout 240 backend ai-service caddy
    ;;
  rollback-app-reviewed)
    # Set RELEASE_ID in the private compose env to the reviewed prior SHA first.
    compose up -d --no-build --pull never --wait --wait-timeout 240 backend ai-service caddy
    ;;
  status)
    compose ps
    mapfile -t containers < <(compose ps -q)
    if ((${#containers[@]})); then docker stats --no-stream "${containers[@]}"; fi
    ;;
  *) echo 'Usage: release.sh {build|dependencies|migrate-reviewed|adopt-baseline-reviewed|restore-legacy-history-reviewed|start|rollback-app-reviewed|status}' >&2; exit 1 ;;
esac
