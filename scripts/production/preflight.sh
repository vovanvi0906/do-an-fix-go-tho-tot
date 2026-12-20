#!/usr/bin/env bash
set -euo pipefail
source "$(dirname -- "$0")/common.sh"
command -v python3 >/dev/null
command -v curl >/dev/null
docker info >/dev/null
docker compose version
compose config --quiet
# Production image builds need substantially more space than source checkout.
root_dir=$(docker info --format '{{.DockerRootDir}}')
[[ -d $root_dir ]] || root_dir=/
free_kb=$(df -Pk "$root_dir" | awk 'NR==2 {print $4}')
[[ $free_kb -ge 12582912 ]] || { echo 'STOP: Docker filesystem needs >=12 GiB free for sequential builds.' >&2; exit 1; }
python3 "$ROOT/scripts/production/validate-inputs.py" "$FIXGO_COMPOSE_ENV"
echo 'Preflight configuration checks passed; this is not an AI quality or cloud readiness result.'
