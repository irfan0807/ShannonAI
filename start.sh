#!/usr/bin/env bash
set -euo pipefail

# ─── Colors ───────────────────────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

info()    { echo -e "${CYAN}ℹ ${NC} $*"; }
success() { echo -e "${GREEN}✔ ${NC} $*"; }
warn()    { echo -e "${YELLOW}⚠ ${NC} $*"; }
error()   { echo -e "${RED}✖ ${NC} $*"; }

# ─── Root directory ───────────────────────────────────────────────────────────
ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT_DIR"

# ─── Check if dependencies are installed ──────────────────────────────────────
if [ ! -d "node_modules" ] || [ ! -d "api/node_modules" ] || [ ! -d "frontend/node_modules" ]; then
  warn "Dependencies not installed. Running setup first..."
  bash "$ROOT_DIR/setup.sh"
fi

# ─── Parse flags ──────────────────────────────────────────────────────────────
START_SHANNON=false

for arg in "$@"; do
  case $arg in
    --with-shannon)
      START_SHANNON=true
      shift
      ;;
    --help|-h)
      echo ""
      echo -e "${BOLD}Shannon AI — Start Script${NC}"
      echo ""
      echo "Usage: ./start.sh [options]"
      echo ""
      echo "Options:"
      echo "  --with-shannon   Also start Shannon core (Docker required)"
      echo "  -h, --help       Show this help message"
      echo ""
      echo "Examples:"
      echo "  ./start.sh                  Start API + Frontend only"
      echo "  ./start.sh --with-shannon   Start everything including Shannon core"
      echo ""
      exit 0
      ;;
  esac
done

# ─── Start Shannon core (optional) ───────────────────────────────────────────
if [ "$START_SHANNON" = true ]; then
  if command -v docker &>/dev/null; then
    info "Starting Shannon core infrastructure (Temporal + Workers)..."
    cd "$ROOT_DIR/shannon-core"
    docker compose up -d
    success "Shannon core is starting in the background."
    echo -e "  Temporal UI  →  ${GREEN}http://localhost:8233${NC}"
    cd "$ROOT_DIR"
  else
    error "Docker is required to run Shannon core. Skipping..."
  fi
fi

# ─── Start API + Frontend ────────────────────────────────────────────────────
echo ""
info "Starting API server and Frontend..."
echo ""
echo -e "  API server   →  ${GREEN}http://localhost:3001${NC}"
echo -e "  Frontend     →  ${GREEN}http://localhost:3000${NC}"
echo ""
echo -e "  Press ${BOLD}Ctrl+C${NC} to stop."
echo ""

npm run dev
