#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT_DIR"

if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
  if ! docker info >/dev/null 2>&1; then
    echo "Docker is installed but not running or you lack Docker permissions."
    echo "Try: sudo systemctl start docker"
    exit 1
  fi

  echo "Starting the complete project with Docker Compose..."
  docker compose up --build -d

  echo
  echo "Frontend:  http://localhost:5173"
  echo "Backend:   http://localhost:8080"
  echo "API docs:  http://localhost:8080/actuator/health"
  echo "pgAdmin:   http://localhost:5050"
  exit 0
fi

if [[ ! -x "$ROOT_DIR/backend/mvnw" ]]; then
  echo "Backend Maven wrapper is missing."
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "npm is required for the fallback local launcher."
  exit 1
fi

cd "$ROOT_DIR/frontend-react"
if [[ ! -d node_modules ]]; then
  npm install
fi

(cd "$ROOT_DIR/backend" && ./mvnw spring-boot:run) &
BACKEND_PID=$!

cleanup() {
  kill "$BACKEND_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

npm run dev -- --host 0.0.0.0
