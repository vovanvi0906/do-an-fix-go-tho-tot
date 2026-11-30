#!/usr/bin/env bash
set -Eeuo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
export PATH="$ANDROID_HOME/platform-tools:$PATH"

export NVM_DIR="$HOME/.nvm"
if [ -s "$NVM_DIR/nvm.sh" ]; then
  set +u
  source "$NVM_DIR/nvm.sh"
  set -u
fi

bash scripts/dev-usb-connect.sh "$@"
echo "Starting worker-app Metro (port 8082)..."
cd worker-app && FACE_RESEARCH_APP=false npm run start:debug -- --localhost
