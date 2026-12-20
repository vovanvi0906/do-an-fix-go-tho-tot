#!/usr/bin/env bash
set -euo pipefail
ROOT=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
: "${FIXGO_COMPOSE_ENV:?Set absolute path to private compose.env}"
[[ $FIXGO_COMPOSE_ENV = /* && -f $FIXGO_COMPOSE_ENV ]] || { echo 'Private compose env must be an existing absolute file.' >&2; exit 1; }
FIXGO_SCOPE=$(python3 "$ROOT/scripts/production/validate-inputs.py" --print-scope "$FIXGO_COMPOSE_ENV")
FIXGO_COMPOSE_FILES=(-f "$ROOT/docker-compose.prod.yml")
if [[ $FIXGO_SCOPE = thesis-demo ]]; then
  FIXGO_PROJECT=${FIXGO_PROJECT:-fixgo-demo}
  [[ $FIXGO_PROJECT = fixgo-demo || $FIXGO_PROJECT = fixgo-demo-* ]] || { echo 'Demo requires a separate fixgo-demo project.' >&2; exit 1; }
  FIXGO_COMPOSE_FILES+=(-f "$ROOT/docker-compose.demo.yml")
else
  FIXGO_PROJECT=${FIXGO_PROJECT:-fixgo-production}
  [[ $FIXGO_PROJECT != fixgo-demo && $FIXGO_PROJECT != fixgo-demo-* ]] || { echo 'Commercial scope cannot use a demo project.' >&2; exit 1; }
fi
[[ $FIXGO_PROJECT =~ ^fixgo-[a-z0-9-]+$ ]] || { echo 'Unexpected project name.' >&2; exit 1; }
compose() {
  # The validated private file owns the access boundary, never an inherited shell override.
  env -u DEMO_ALLOWED_CIDRS -u FIXGO_DEPLOYMENT_SCOPE docker compose --project-directory "$ROOT" --env-file "$FIXGO_COMPOSE_ENV" -p "$FIXGO_PROJECT" "${FIXGO_COMPOSE_FILES[@]}" "$@"
}
