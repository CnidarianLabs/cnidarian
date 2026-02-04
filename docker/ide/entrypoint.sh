#!/bin/bash
# Jellyfish IDE Entrypoint
#
# Configures code-server based on environment variables and starts the server.

set -e

# Colors for logging
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# ============================================================================
# Configuration
# ============================================================================

# Workspace configuration
WORKSPACE_ID="${WORKSPACE_ID:-default}"
AGENT_ID="${AGENT_ID:-unknown}"
WORKSPACE_DIR="${WORKSPACE_DIR:-/workspace}"

# Authentication
AUTH_TYPE="${AUTH_TYPE:-none}"
HASHED_PASSWORD="${HASHED_PASSWORD:-}"
PASSWORD="${PASSWORD:-}"

# Network
BIND_ADDR="${BIND_ADDR:-0.0.0.0:8080}"
PROXY_DOMAIN="${PROXY_DOMAIN:-}"

# Features
DISABLE_TELEMETRY="${DISABLE_TELEMETRY:-true}"
DISABLE_UPDATE_CHECK="${DISABLE_UPDATE_CHECK:-true}"
ENABLE_PROPOSED_API="${ENABLE_PROPOSED_API:-true}"

# ============================================================================
# Setup
# ============================================================================

log_info "Starting Jellyfish IDE Container"
log_info "Workspace ID: ${WORKSPACE_ID}"
log_info "Agent ID: ${AGENT_ID}"
log_info "Workspace Directory: ${WORKSPACE_DIR}"

# Create workspace directory if it doesn't exist
if [ ! -d "${WORKSPACE_DIR}" ]; then
    log_info "Creating workspace directory: ${WORKSPACE_DIR}"
    mkdir -p "${WORKSPACE_DIR}"
fi

# Set proper permissions
if [ "$(stat -c '%U' ${WORKSPACE_DIR})" != "coder" ]; then
    log_warn "Fixing workspace permissions..."
    chown -R coder:coder "${WORKSPACE_DIR}" 2>/dev/null || true
fi

# ============================================================================
# Git Configuration
# ============================================================================

# Configure git if not already done
if [ ! -f "${HOME}/.gitconfig" ]; then
    log_info "Setting up git configuration..."
    git config --global user.email "${GIT_EMAIL:-agent@jellyfish.ai}"
    git config --global user.name "${GIT_NAME:-Jellyfish Agent}"
    git config --global init.defaultBranch main
    git config --global pull.rebase false
    git config --global core.editor "code-server --wait"
fi

# ============================================================================
# Build code-server arguments
# ============================================================================

ARGS=()

# Bind address
ARGS+=("--bind-addr" "${BIND_ADDR}")

# Authentication
if [ "${AUTH_TYPE}" = "password" ]; then
    if [ -n "${HASHED_PASSWORD}" ]; then
        ARGS+=("--hashed-password" "${HASHED_PASSWORD}")
    elif [ -n "${PASSWORD}" ]; then
        export PASSWORD
        ARGS+=("--auth" "password")
    else
        log_warn "Password auth requested but no password set, falling back to none"
        ARGS+=("--auth" "none")
    fi
else
    ARGS+=("--auth" "none")
fi

# Proxy domain for reverse proxy setups
if [ -n "${PROXY_DOMAIN}" ]; then
    ARGS+=("--proxy-domain" "${PROXY_DOMAIN}")
fi

# Telemetry
if [ "${DISABLE_TELEMETRY}" = "true" ]; then
    ARGS+=("--disable-telemetry")
fi

# Update check
if [ "${DISABLE_UPDATE_CHECK}" = "true" ]; then
    ARGS+=("--disable-update-check")
fi

# Proposed API for extensions
if [ "${ENABLE_PROPOSED_API}" = "true" ]; then
    ARGS+=("--enable-proposed-api")
fi

# Workspace path (last argument)
ARGS+=("${WORKSPACE_DIR}")

# ============================================================================
# Signal handling for graceful shutdown
# ============================================================================

shutdown() {
    log_info "Received shutdown signal, cleaning up..."

    # Save any unsaved work indicator
    if [ -f "${WORKSPACE_DIR}/.jellyfish-session" ]; then
        echo "shutdown_time=$(date -Iseconds)" >> "${WORKSPACE_DIR}/.jellyfish-session"
    fi

    # Kill code-server gracefully
    if [ -n "${CODE_SERVER_PID}" ]; then
        kill -TERM "${CODE_SERVER_PID}" 2>/dev/null || true
        wait "${CODE_SERVER_PID}" 2>/dev/null || true
    fi

    log_info "Shutdown complete"
    exit 0
}

trap shutdown SIGTERM SIGINT SIGQUIT

# ============================================================================
# Session tracking
# ============================================================================

# Create session file
cat > "${WORKSPACE_DIR}/.jellyfish-session" << EOF
workspace_id=${WORKSPACE_ID}
agent_id=${AGENT_ID}
start_time=$(date -Iseconds)
container_id=$(hostname)
EOF

# ============================================================================
# Start code-server
# ============================================================================

log_info "Starting code-server with args: ${ARGS[*]}"

# Start code-server in background to allow signal handling
exec dumb-init -- code-server "${ARGS[@]}" &
CODE_SERVER_PID=$!

# Wait for code-server
wait ${CODE_SERVER_PID}
