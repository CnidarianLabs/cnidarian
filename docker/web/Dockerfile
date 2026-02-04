# Jellyfish Web Dashboard Container
# Next.js application with React
#
# Features:
# - Server-side rendering
# - Static file serving
# - API proxy to backend
# - Health checks

FROM node:25-slim AS base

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
COPY apps/web/package.json ./apps/web/

# Install dependencies
RUN pnpm install --frozen-lockfile

# ============================================================================
# Build stage
# ============================================================================
FROM deps AS build

# Copy source code
COPY apps/web/ ./apps/web/
COPY tsconfig.json ./

# Set build-time environment variables
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}

# Build the application
RUN pnpm --filter web build

# ============================================================================
# Production stage
# ============================================================================
FROM node:25-slim AS production

# Install dumb-init
RUN apt-get update && apt-get install -y --no-install-recommends \
    dumb-init \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Create non-root user
RUN groupadd -r jellyfish && useradd -r -g jellyfish jellyfish

WORKDIR /app

# Copy built application
COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build /app/apps/web/public ./apps/web/public

# Set ownership
RUN chown -R jellyfish:jellyfish /app

# Switch to non-root user
USER jellyfish

# Environment variables
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
    CMD curl -f http://localhost:3000/api/health || exit 1

# Start with dumb-init
ENTRYPOINT ["/usr/bin/dumb-init", "--"]
CMD ["node", "apps/web/server.js"]
