#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$ROOT_DIR/server"
WEB_DIR="$ROOT_DIR/web"
LOGS_DIR="$ROOT_DIR/logs"
SERVER_PORT="${SERVER_PORT:-8000}"
WEB_PORT="${WEB_PORT:-3000}"

mkdir -p "$LOGS_DIR"

resolve_python() {
  if [[ -x "$SERVER_DIR/venv/bin/python" ]]; then
    echo "$SERVER_DIR/venv/bin/python"
    return 0
  fi
  if [[ -x "$SERVER_DIR/.venv/bin/python" ]]; then
    echo "$SERVER_DIR/.venv/bin/python"
    return 0
  fi
  return 1
}

resolve_node() {
  if [[ -x "$ROOT_DIR/runtimes/node/bin/node" ]]; then
    echo "$ROOT_DIR/runtimes/node/bin/node"
    return 0
  fi
  if command -v node >/dev/null 2>&1; then
    command -v node
    return 0
  fi
  return 1
}

wait_http() {
  local url="$1"
  local timeout="${2:-60}"
  local request_timeout="${3:-4}"
  local elapsed=0

  while (( elapsed < timeout )); do
    if command -v curl >/dev/null 2>&1; then
      if curl -fsS --max-time "$request_timeout" "$url" >/dev/null 2>&1; then
        return 0
      fi
    elif command -v wget >/dev/null 2>&1; then
      if wget -q --timeout="$request_timeout" -O /dev/null "$url" >/dev/null 2>&1; then
        return 0
      fi
    fi
    sleep 1
    elapsed=$((elapsed + 1))
  done

  return 1
}

PYTHON_BIN="$(resolve_python || true)"
if [[ -z "$PYTHON_BIN" ]]; then
  echo "[ERROR] Python venv not found in server/venv or server/.venv"
  echo "Run: cd server && ./setup.sh"
  exit 1
fi

NEXT_BIN="$WEB_DIR/node_modules/next/dist/bin/next"
if [[ ! -f "$NEXT_BIN" ]]; then
  echo "[ERROR] web/node_modules not ready."
  echo "Run: cd web && pnpm install"
  exit 1
fi

NODE_BIN="$(resolve_node || true)"
if [[ -z "$NODE_BIN" ]]; then
  echo "[ERROR] Node runtime not found."
  echo "Install Node or place bundled runtime at runtimes/node/bin/node"
  exit 1
fi

SERVER_LOG="$LOGS_DIR/server.log"
WEB_LOG="$LOGS_DIR/web.log"
WEB_MODE="dev"

if [[ -f "$WEB_DIR/.next/BUILD_ID" ]]; then
  WEB_MODE="start"
fi

cleanup() {
  set +e
  if [[ -n "${WEB_PID:-}" ]] && kill -0 "$WEB_PID" 2>/dev/null; then
    kill "$WEB_PID" 2>/dev/null || true
  fi
  if [[ -n "${SERVER_PID:-}" ]] && kill -0 "$SERVER_PID" 2>/dev/null; then
    kill "$SERVER_PID" 2>/dev/null || true
  fi
}

trap cleanup EXIT INT TERM

echo "Starting backend on port $SERVER_PORT..."
(
  cd "$SERVER_DIR"
  "$PYTHON_BIN" -m uvicorn main:app --host 0.0.0.0 --port "$SERVER_PORT"
) >"$SERVER_LOG" 2>&1 &
SERVER_PID=$!

echo "Starting frontend on port $WEB_PORT..."
(
  cd "$WEB_DIR"
  "$NODE_BIN" "$NEXT_BIN" "$WEB_MODE" -p "$WEB_PORT"
) >"$WEB_LOG" 2>&1 &
WEB_PID=$!

if ! wait_http "http://localhost:$SERVER_PORT/health" 70 4; then
  echo "[ERROR] Backend failed readiness check. See $SERVER_LOG"
  exit 1
fi

if ! wait_http "http://localhost:$WEB_PORT" 150 10; then
  echo "[ERROR] Frontend failed readiness check. See $WEB_LOG"
  exit 1
fi

echo "AXON 369 is running"
echo "Backend: http://localhost:$SERVER_PORT"
echo "Frontend: http://localhost:$WEB_PORT"
echo "Server PID: $SERVER_PID"
echo "Web PID: $WEB_PID"
echo "Logs:"
echo "  $SERVER_LOG"
echo "  $WEB_LOG"

if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "http://localhost:$WEB_PORT" >/dev/null 2>&1 || true
elif command -v open >/dev/null 2>&1; then
  open "http://localhost:$WEB_PORT" >/dev/null 2>&1 || true
fi

echo "Press Enter to stop all services..."
read -r _
