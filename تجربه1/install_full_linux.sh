#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$ROOT_DIR/server"
WEB_DIR="$ROOT_DIR/web"

SUDO=""
if [[ "${EUID:-$(id -u)}" -ne 0 ]]; then
  if command -v sudo >/dev/null 2>&1; then
    SUDO="sudo"
  else
    echo "[ERROR] Please run as root or install sudo."
    exit 1
  fi
fi

PKG_MANAGER=""
if command -v apt-get >/dev/null 2>&1; then
  PKG_MANAGER="apt"
elif command -v dnf >/dev/null 2>&1; then
  PKG_MANAGER="dnf"
elif command -v yum >/dev/null 2>&1; then
  PKG_MANAGER="yum"
elif command -v pacman >/dev/null 2>&1; then
  PKG_MANAGER="pacman"
elif command -v zypper >/dev/null 2>&1; then
  PKG_MANAGER="zypper"
fi

install_packages() {
  if [[ -z "$PKG_MANAGER" ]]; then
    echo "[ERROR] Unsupported Linux package manager."
    echo "Install dependencies manually: python3, python3-venv, python3-pip, nodejs, npm"
    exit 1
  fi

  case "$PKG_MANAGER" in
    apt)
      $SUDO apt-get update
      $SUDO apt-get install -y "$@"
      ;;
    dnf)
      $SUDO dnf install -y "$@"
      ;;
    yum)
      $SUDO yum install -y "$@"
      ;;
    pacman)
      $SUDO pacman -Sy --noconfirm "$@"
      ;;
    zypper)
      $SUDO zypper --non-interactive install "$@"
      ;;
  esac
}

ensure_python() {
  if command -v python3 >/dev/null 2>&1; then
    return
  fi

  echo "[INFO] python3 not found. Installing..."
  case "$PKG_MANAGER" in
    apt) install_packages python3 python3-venv python3-pip ;;
    dnf|yum) install_packages python3 python3-pip ;;
    pacman) install_packages python python-pip ;;
    zypper) install_packages python3 python3-pip ;;
  esac
}

ensure_node_and_npm() {
  if command -v node >/dev/null 2>&1 && command -v npm >/dev/null 2>&1; then
    return
  fi

  echo "[INFO] Node.js/npm not found. Installing..."
  case "$PKG_MANAGER" in
    apt|dnf|yum|zypper) install_packages nodejs npm ;;
    pacman) install_packages nodejs npm ;;
  esac
}

echo "=========================================="
echo "AXON 369 full installer for Linux"
echo "=========================================="

ensure_python
ensure_node_and_npm

if ! command -v pnpm >/dev/null 2>&1; then
  echo "[INFO] pnpm not found. Installing..."
  if command -v corepack >/dev/null 2>&1; then
    corepack enable
    corepack prepare pnpm@latest --activate
  else
    $SUDO npm install -g pnpm
  fi
fi

echo "[STEP] Installing backend dependencies..."
cd "$SERVER_DIR"

if [[ ! -x ".venv/bin/python" ]]; then
  python3 -m venv .venv
fi

".venv/bin/python" -m pip install --upgrade pip wheel
".venv/bin/python" -m pip install -r requirements.txt

if [[ ! -f ".env" ]]; then
  cp .env.example .env
  echo "[INFO] Created server/.env from template."
fi

echo "[STEP] Installing frontend dependencies..."
cd "$WEB_DIR"
pnpm install

echo ""
echo "=========================================="
echo "Installation completed successfully"
echo "Next step: ./run_project_linux.sh"
echo "=========================================="
