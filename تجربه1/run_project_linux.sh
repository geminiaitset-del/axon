#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

if [[ ! -x "server/.venv/bin/python" && ! -x "server/venv/bin/python" ]]; then
  echo "[ERROR] Backend environment not found."
  echo "Run ./install_full_linux.sh first."
  exit 1
fi

if [[ ! -f "web/node_modules/next/dist/bin/next" ]]; then
  echo "[ERROR] Frontend dependencies not found."
  echo "Run ./install_full_linux.sh first."
  exit 1
fi

chmod +x "$ROOT_DIR/start.sh"
exec "$ROOT_DIR/start.sh"
