#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

echo "[1/4] Checking Python venv..."
if [[ -x "server/venv/bin/python" || -x "server/.venv/bin/python" ]]; then
  true
else
  echo "[ERROR] Python venv not found in server/venv or server/.venv"
  echo "Run: cd server && ./setup.sh"
  exit 1
fi

echo "[2/4] Checking web dependencies..."
if [[ ! -f "web/node_modules/next/dist/bin/next" ]]; then
  echo "[ERROR] web dependencies missing"
  echo "Run: cd web && pnpm install"
  exit 1
fi

echo "[3/4] Copying local Node runtime..."
NODE_PATH="$(command -v node || true)"
if [[ -z "$NODE_PATH" ]]; then
  echo "[ERROR] node not found in PATH"
  echo "Install Node once on build machine, then rerun this script"
  exit 1
fi

mkdir -p "runtimes/node/bin"
cp "$NODE_PATH" "runtimes/node/bin/node"
chmod +x "runtimes/node/bin/node"

echo "[4/4] Portable runtime is ready"
echo "You can now copy this project folder to another Linux machine and run ./start.sh without downloads"
