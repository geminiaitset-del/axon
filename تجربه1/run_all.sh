#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

case "$(uname -s)" in
  Linux*)
    chmod +x "$ROOT_DIR/run_project_linux.sh"
    exec "$ROOT_DIR/run_project_linux.sh"
    ;;
  *)
    echo "This script is for Linux only. Use run_all.bat on Windows."
    exit 1
    ;;
esac
