#!/usr/bin/env bash
set -Eeuo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")"
FIXGO_USB_ROOT="$(pwd -P)"
export PYTHONDONTWRITEBYTECODE=1
export ULTRALYTICS_AUTOINSTALL=false

# Load NVM
export NVM_DIR="$HOME/.nvm"
if [ -s "$NVM_DIR/nvm.sh" ]; then
  set +u
  source "$NVM_DIR/nvm.sh"
  set -u
fi

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
export PATH="$ANDROID_HOME/platform-tools:$PATH"

echo "=========================================="
echo " FIXGO - ANDROID USB DEVELOPMENT"
echo "=========================================="

# Kiểm tra cấu hình
if [ ! -f server/.env ]; then
  echo "ERROR: Thiếu server/.env"
  exit 1
fi

if [ ! -x ai-service/.venv/bin/python ]; then
  echo "ERROR: Thiếu AI virtual environment."
  echo "Tạo virtualenv riêng tại ai-service/.venv và cài requirements; không dùng dev-local.sh vì script đó có db push."
  exit 1
fi

if [ ! -f customer-app/.env.local ] ||
   [ ! -f worker-app/.env.local ]; then
  echo "ERROR: Chưa có .env.local cho 2 app."
  exit 1
fi

# Kiểm tra cả API và Socket dùng localhost
for app in customer-app worker-app; do
  if ! grep -qx \
    'EXPO_PUBLIC_API_URL=http://127.0.0.1:3000/api' \
    "$app/.env.local" ||
     ! grep -qx \
    'EXPO_PUBLIC_SOCKET_URL=http://127.0.0.1:3000' \
    "$app/.env.local"; then
    echo "ERROR: $app/.env.local chưa cấu hình USB localhost."
    exit 1
  fi
done

# Không dùng nhầm listener từ worktree khác; kiểm tra trước mọi side effect.
node scripts/assert-usb-ports-free.cjs
echo "Source worktree: $FIXGO_USB_ROOT"
echo "Backend: $FIXGO_USB_ROOT/server"
echo "FastAPI: $FIXGO_USB_ROOT/ai-service/main.py"
echo "Customer: $FIXGO_USB_ROOT/customer-app (8081)"
echo "Worker: $FIXGO_USB_ROOT/worker-app (8082)"

# Khởi động Docker services
echo "Starting PostgreSQL and Redis..."
# Các worktree dùng chung container_name. Không yêu cầu Compose của worktree mới
# tạo lại container thuộc project khác (có thể conflict hoặc thay đổi stack đang dùng).
if docker inspect ondemand_postgres ondemand_redis >/dev/null 2>&1; then
  for container in ondemand_postgres ondemand_redis; do
    if [ "$(docker inspect -f '{{.State.Running}}' "$container")" != true ]; then
      echo "ERROR: $container đã tồn tại nhưng chưa chạy. Điều phối stack trước khi chạy USB."
      exit 1
    fi
  done
  echo "Reusing running PostgreSQL/Redis containers; no compose changes."
elif docker inspect ondemand_postgres >/dev/null 2>&1 || docker inspect ondemand_redis >/dev/null 2>&1; then
  echo "ERROR: Stack PostgreSQL/Redis chỉ tồn tại một phần. Điều phối stack trước khi chạy USB."
  exit 1
else
  docker compose up -d postgres redis
fi

# Prisma: chỉ generate, không sửa database schema
echo "Checking Prisma..."
(
  cd server
  npx prisma validate
  npx prisma generate
  node scripts/usb-runtime-preflight.cjs
)

BUILD_CUSTOMER=false
BUILD_WORKER=false
USB_CONNECT_ARGS=()
DEVICE_SERIAL=""

while [ $# -gt 0 ]; do
  case "$1" in
    --build|--build-customer)
      BUILD_CUSTOMER=true
      shift
      ;;
    --build-worker)
      BUILD_WORKER=true
      shift
      ;;
    --build-all)
      BUILD_CUSTOMER=true
      BUILD_WORKER=true
      shift
      ;;
    --device)
      if [ $# -lt 2 ]; then
        echo "ERROR: Thiếu serial sau --device"
        exit 1
      fi
      DEVICE_SERIAL="$2"
      USB_CONNECT_ARGS+=("$1" "$2")
      shift 2
      ;;
    -h|--help)
      echo "Cách dùng: ./dev-local-usb.sh [tùy chọn]"
      echo "  --build, --build-customer  Build và cài customer-app qua USB trước khi chạy"
      echo "  --build-worker             Build và cài worker-app qua USB trước khi chạy"
      echo "  --build-all                Build và cài cả 2 app qua USB trước khi chạy"
      echo "  --device <SERIAL>          Chọn thiết bị Android cụ thể (khi cắm nhiều máy)"
      exit 0
      ;;
    *)
      USB_CONNECT_ARGS+=("$1")
      shift
      ;;
  esac
done

# ADB Reverse
echo "Configuring Android USB..."
bash scripts/dev-usb-connect.sh "${USB_CONNECT_ARGS[@]}"

if [ "$BUILD_CUSTOMER" = true ] || [ "$BUILD_WORKER" = true ]; then
  DEVICE_ARGS=()
  if [ -n "$DEVICE_SERIAL" ]; then
    DEVICE_ARGS=(--device "$DEVICE_SERIAL")
  fi
  if [ "$BUILD_CUSTOMER" = true ]; then
    echo "Building and installing customer-app via USB..."
    (cd customer-app && npx expo run:android --no-bundler "${DEVICE_ARGS[@]}")
  fi
  if [ "$BUILD_WORKER" = true ]; then
    echo "Building and installing worker-app via USB..."
    (cd worker-app && npx expo run:android --no-bundler "${DEVICE_ARGS[@]}")
  fi
fi

echo ""
echo "=========================================="
echo " FIXGO SERVICES"
echo "=========================================="
echo " Backend:    http://127.0.0.1:3000/api"
echo " Swagger:    http://127.0.0.1:3000/api/docs"
echo " AI Service: http://127.0.0.1:8000/docs"
echo " Admin Web:  http://127.0.0.1:5173"
echo ""
echo " Customer Metro: 8081"
echo " Worker Metro:   8082"
echo "=========================================="

# Khởi động Backend + AI + Admin + hai Metro từ chính worktree này.
# CI chặn Expo tự chọn cổng khác khi có tranh chấp sau bước preflight.
npx --yes concurrently -k \
  -n "SERVER,AI,CLIENT,CUSTOMER,WORKER" \
  -c "blue,magenta,cyan,green,yellow" \
  "cd server && npm run dev" \
  "node scripts/start-usb-ai.cjs" \
  "cd client && npm run dev -- --strictPort" \
  "cd customer-app && CI=1 npm run start:debug -- --localhost" \
  "cd worker-app && FACE_RESEARCH_APP=false CI=1 npm run start:debug -- --localhost"
