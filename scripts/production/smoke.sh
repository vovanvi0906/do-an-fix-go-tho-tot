#!/usr/bin/env bash
set -euo pipefail
: "${FIXGO_SMOKE_ORIGIN:?Set reviewed origin, e.g. http://127.0.0.1:18080 or https://api.domain}"
[[ $FIXGO_SMOKE_ORIGIN =~ ^https?://[^/]+$ ]] || { echo 'Origin must not include a path.' >&2; exit 1; }
curl --fail --silent --show-error --max-time 15 "$FIXGO_SMOKE_ORIGIN/api/health"
for path in /api/docs /api/health/ready /ai/face-enroll /api/test-face /api/payments/webhook/mock-success; do
  status=$(curl --silent --output /dev/null --write-out '%{http_code}' --max-time 15 "$FIXGO_SMOKE_ORIGIN$path")
  [[ $status = 404 ]] || { echo "STOP: unexpected public response for $path ($status)" >&2; exit 1; }
done
echo 'Public liveness and blocked-route smoke checks passed. Authenticated REST/Socket.IO QA remains separate.'
