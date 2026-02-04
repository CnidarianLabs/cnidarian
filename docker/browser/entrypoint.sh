#!/bin/bash
# Jellyfish Browser Service Entrypoint

set -e

echo "[Browser] Starting Jellyfish Browser Service"
echo "[Browser] Max Contexts: ${MAX_CONTEXTS:-10}"
echo "[Browser] Default Timeout: ${DEFAULT_TIMEOUT:-30000}ms"

# Start the Node.js service
exec node dist/index.js
