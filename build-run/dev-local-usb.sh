#!/usr/bin/env bash
set -Eeuo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
export PYTHONDONTWRITEBYTECODE=1
export ULTRALYTICS_AUTOINSTALL=false
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
export PATH="$ANDROID_HOME/platform-tools:$PATH"

export NVM_DIR="$HOME/.nvm"
if [ -s "$NVM_DIR/nvm.sh" ]; then
  set +u
  source "$NVM_DIR/nvm.sh"
  set -u
fi

# Chỉ kiểm tra các service do script này chạy; Metro được chạy ở terminal riêng.
# Dừng trước Docker/Prisma/ADB khi một stack khác đang giữ cổng.
node scripts/assert-usb-ports-free.cjs 3000 8000 5173

echo "Starting PostgreSQL and Redis..."
if docker inspect ondemand_postgres ondemand_redis >/dev/null 2>&1; then
  for container in ondemand_postgres ondemand_redis; do
    if [ "$(docker inspect -f '{{.State.Running}}' "$container")" != true ]; then
      echo "ERROR: $container đã tồn tại nhưng chưa chạy."
      exit 1
    fi
  done
else
  docker compose up -d postgres redis
fi

(cd server && npx prisma validate && npx prisma generate)
bash scripts/dev-usb-connect.sh "$@"

echo "Starting Backend (3000), AI Service (8000), Admin Web (5173)..."
npx --yes concurrently -k \
  -n "SERVER,AI,CLIENT" \
  -c "blue,magenta,cyan" \
  "cd server && npm run dev" \
  "node scripts/start-usb-ai.cjs" \
  "cd client && npm run dev -- --strictPort"

