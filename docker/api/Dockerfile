# Jellyfish API Container
# Express.js REST API with WebSocket support
#
# Features:
# - RESTful API for agent management
# - WebSocket for real-time updates
# - Integration with browser and IDE services
# - Health checks and graceful shutdown

FROM node:20-slim AS base

# Install pnpm
RUN npm install -g pnpm@9

# Set working directory
WORKDIR /app

# ============================================================================
# Dependencies stage
# ============================================================================
FROM base AS deps

# Copy package files
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/api/package.json ./packages/api/
COPY packages/core/package.json ./packages/core/

# Install dependencies
RUN pnpm install --frozen-lockfile

# ============================================================================
# Build stage
# ============================================================================
FROM deps AS build

# Copy source code
COPY packages/api/ ./packages/api/
COPY packages/core/ ./packages/core/
COPY tsconfig.json ./

# Build packages
RUN pnpm --filter @jellyfish/core build
RUN pnpm --filter @jellyfish/api build

# ============================================================================
# Production stage
# ============================================================================
FROM node:20-slim AS production

# Install dumb-init for proper signal handling
RUN apt-get update && apt-get install -y --no-install-recommends \
    dumb-init \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Create non-root user
RUN groupadd -r jellyfish && useradd -r -g jellyfish jellyfish

WORKDIR /app

# Copy built application
COPY --from=build /app/packages/api/dist ./dist
COPY --from=build /app/packages/api/package.json ./
COPY --from=build /app/node_modules ./node_modules

# Set ownership
RUN chown -R jellyfish:jellyfish /app

# Switch to non-root user
USER jellyfish

# Environment variables
ENV NODE_ENV=production
ENV PORT=3001

# Expose port
EXPOSE 3001

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:3001/health || exit 1

# Start with dumb-init
ENTRYPOINT ["/usr/bin/dumb-init", "--"]
CMD ["node", "dist/index.js"]
