#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

usage() {
  cat <<'EOF'
Usage: ./scripts/docker-dev.sh [options]

Starts Aion (NestJS API + Next.js Web) in Docker with live auto-reload.
Source directories are bind-mounted for instant code reload, and Docker Compose
watch rebuilds containers automatically when package.json or pnpm-lock.yaml changes.

Options:
  --rebuild   Force a clean rebuild (--no-cache) before starting
  --down      Stop and remove running development containers
  --logs      Follow logs for running development containers
  -h, --help  Show this help message
EOF
}

resolve_compose_cmd() {
  if docker compose version >/dev/null 2>&1; then
    echo "docker compose"
    return 0
  fi

  if command -v docker-compose >/dev/null 2>&1; then
    echo "docker-compose"
    return 0
  fi

  return 1
}

if ! command -v docker >/dev/null 2>&1; then
  echo "Error: docker CLI is not installed or not in PATH." >&2
  exit 1
fi

MODE="up"
while (($# > 0)); do
  case "$1" in
    --rebuild)
      MODE="rebuild"
      ;;
    --down)
      MODE="down"
      ;;
    --logs)
      MODE="logs"
      ;;
    -h | --help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 1
      ;;
  esac
  shift
done

if ! COMPOSE_STR="$(resolve_compose_cmd)"; then
  echo "Error: Docker Compose ('docker compose' plugin or 'docker-compose') is not installed." >&2
  echo "Install the Docker Compose v2 plugin (e.g. 'docker-compose-plugin' / 'docker-compose') and retry." >&2
  exit 1
fi

read -r -a COMPOSE_CMD <<<"$COMPOSE_STR"

if ! docker info >/dev/null 2>&1; then
  echo "Error: Cannot connect to the Docker daemon. Ensure Docker is running and you have permission to access it." >&2
  exit 1
fi

case "$MODE" in
  down)
    exec "${COMPOSE_CMD[@]}" down
    ;;
  logs)
    exec "${COMPOSE_CMD[@]}" logs -f
    ;;
  rebuild)
    "${COMPOSE_CMD[@]}" build --no-cache
    ;;
esac

echo "Starting Aion Docker development environment with auto-reload..."
echo "  Postgres: localhost:${POSTGRES_PORT:-5432}/${POSTGRES_DB:-aion}"
echo "  API: http://localhost:${API_PORT:-3000}/health"
echo "  Web: http://localhost:3001"
echo "  Auto-reload paths: apps/api/src, apps/web/{app,features,shared,public}, packages/{api,ui}/src"

if "${COMPOSE_CMD[@]}" up --help 2>/dev/null | grep -q -- "--watch"; then
  exec "${COMPOSE_CMD[@]}" up --build --watch
else
  exec "${COMPOSE_CMD[@]}" up --build
fi
