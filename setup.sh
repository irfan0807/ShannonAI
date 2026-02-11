#!/usr/bin/env bash
set -euo pipefail

# ─── Colors ───────────────────────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m' # No Color

# ─── Helpers ──────────────────────────────────────────────────────────────────
info()    { echo -e "${CYAN}ℹ ${NC} $*"; }
success() { echo -e "${GREEN}✔ ${NC} $*"; }
warn()    { echo -e "${YELLOW}⚠ ${NC} $*"; }
error()   { echo -e "${RED}✖ ${NC} $*"; }

separator() {
  echo ""
  echo -e "${BOLD}────────────────────────────────────────────────────${NC}"
  echo -e "${BOLD}  $*${NC}"
  echo -e "${BOLD}────────────────────────────────────────────────────${NC}"
  echo ""
}

# ─── Root directory ───────────────────────────────────────────────────────────
ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT_DIR"

# ─── Preflight checks ────────────────────────────────────────────────────────
separator "Preflight Checks"

# Node.js
if command -v node &>/dev/null; then
  NODE_VERSION=$(node -v)
  success "Node.js found: $NODE_VERSION"
  NODE_MAJOR=$(echo "$NODE_VERSION" | sed 's/v//' | cut -d. -f1)
  if [ "$NODE_MAJOR" -lt 18 ]; then
    error "Node.js >= 18 is required (found $NODE_VERSION)"
    exit 1
  fi
else
  error "Node.js is not installed. Please install Node.js >= 18."
  exit 1
fi

# npm
if command -v npm &>/dev/null; then
  success "npm found: $(npm -v)"
else
  error "npm is not installed."
  exit 1
fi

# Docker (optional – needed for Shannon core)
if command -v docker &>/dev/null; then
  success "Docker found: $(docker --version | head -1)"
  DOCKER_AVAILABLE=true
else
  warn "Docker not found. Shannon core infrastructure won't be available."
  DOCKER_AVAILABLE=false
fi

# ─── Install dependencies ────────────────────────────────────────────────────
separator "Installing Dependencies"

info "Installing root dependencies..."
npm install
success "Root dependencies installed."

info "Installing API dependencies..."
cd "$ROOT_DIR/api"
npm install
success "API dependencies installed."

info "Installing Frontend dependencies..."
cd "$ROOT_DIR/frontend"
npm install
success "Frontend dependencies installed."

info "Installing Shannon Core dependencies..."
cd "$ROOT_DIR/shannon-core"
npm install
success "Shannon Core dependencies installed."

# Check for MCP server package.json
if [ -f "$ROOT_DIR/shannon-core/mcp-server/package.json" ]; then
  info "Installing MCP Server dependencies..."
  cd "$ROOT_DIR/shannon-core/mcp-server"
  npm install
  success "MCP Server dependencies installed."
fi

cd "$ROOT_DIR"

# ─── Environment files ───────────────────────────────────────────────────────
separator "Environment Setup"

# API .env
if [ -f "$ROOT_DIR/api/.env" ]; then
  success "API .env already exists — skipping."
elif [ -f "$ROOT_DIR/api/.env.example" ]; then
  cp "$ROOT_DIR/api/.env.example" "$ROOT_DIR/api/.env"
  success "Created api/.env from .env.example — edit it with your settings."
else
  cat > "$ROOT_DIR/api/.env" <<EOF
PORT=3001
TEMPORAL_ADDRESS=localhost:7233
SHANNON_CORE_PATH=../shannon-core
EOF
  success "Created api/.env with defaults."
fi

# Shannon Core .env
if [ -f "$ROOT_DIR/shannon-core/.env" ]; then
  success "Shannon Core .env already exists — skipping."
elif [ -f "$ROOT_DIR/shannon-core/.env.example" ]; then
  cp "$ROOT_DIR/shannon-core/.env.example" "$ROOT_DIR/shannon-core/.env"
  warn "Created shannon-core/.env from .env.example — add your ANTHROPIC_API_KEY."
else
  cat > "$ROOT_DIR/shannon-core/.env" <<EOF
ANTHROPIC_API_KEY=your-api-key-here
EOF
  warn "Created shannon-core/.env — add your ANTHROPIC_API_KEY before running Shannon."
fi

# ─── Summary ──────────────────────────────────────────────────────────────────
separator "Setup Complete 🎉"

echo -e "To ${BOLD}start the app${NC} (API + Frontend), run:"
echo ""
echo -e "  ${CYAN}npm run dev${NC}"
echo ""
echo -e "This starts:"
echo -e "  • API server   →  ${GREEN}http://localhost:3001${NC}"
echo -e "  • Frontend     →  ${GREEN}http://localhost:3000${NC}"
echo ""

if [ "$DOCKER_AVAILABLE" = true ]; then
  echo -e "To start ${BOLD}Shannon core infrastructure${NC} (Temporal + Workers):"
  echo ""
  echo -e "  ${CYAN}npm run shannon:start${NC}"
  echo ""
fi

echo -e "Or run everything with the start script:"
echo ""
echo -e "  ${CYAN}./start.sh${NC}"
echo ""
