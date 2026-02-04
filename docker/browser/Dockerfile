# Jellyfish Browser Container
# Playwright-based browser automation with sandboxing
#
# Features:
# - Chromium, Firefox, and WebKit browsers
# - Network isolation support
# - Screenshot and PDF generation
# - Video recording capability
# - Resource limits enforced

FROM mcr.microsoft.com/playwright:v1.58.1-noble

# Labels
LABEL org.opencontainers.image.title="Jellyfish Browser"
LABEL org.opencontainers.image.description="Sandboxed browser automation for Jellyfish agents"
LABEL org.opencontainers.image.vendor="Jellyfish"

# Switch to root for installation
USER root

# Install additional utilities
RUN apt-get update && apt-get install -y --no-install-recommends \
    # Process management
    dumb-init \
    # Network tools
    curl \
    iputils-ping \
    dnsutils \
    # File utilities
    jq \
    # Fonts for proper rendering
    fonts-noto-cjk \
    fonts-noto-color-emoji \
    # Clean up
    && rm -rf /var/lib/apt/lists/*

# Create non-root user for running browser
RUN groupadd -r jellyfish && useradd -r -g jellyfish -G audio,video jellyfish \
    && mkdir -p /home/jellyfish/Downloads /home/jellyfish/.cache \
    && chown -R jellyfish:jellyfish /home/jellyfish

# Create directories for browser data
RUN mkdir -p /data/screenshots /data/videos /data/downloads /data/sessions \
    && chown -R jellyfish:jellyfish /data

# Create app directory
WORKDIR /app

# Copy package files
COPY package.json pnpm-lock.yaml* ./

# Install pnpm and all dependencies (including devDependencies for build)
RUN npm install -g pnpm@9 \
    && pnpm install

# Copy application code
COPY src/ ./src/
COPY tsconfig.json ./

# Build TypeScript
RUN pnpm exec tsc

# Copy entrypoint and set permissions (as root)
COPY --chown=jellyfish:jellyfish entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

# Switch to non-root user
USER jellyfish

# Environment variables
ENV NODE_ENV=production
ENV BROWSER_DATA_DIR=/data
ENV SCREENSHOTS_DIR=/data/screenshots
ENV VIDEOS_DIR=/data/videos
ENV DOWNLOADS_DIR=/data/downloads
ENV HOME=/home/jellyfish

# Browser-specific settings
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
ENV DISPLAY=:99

# Resource limits (can be overridden)
ENV MAX_CONTEXTS=10
ENV MAX_PAGES_PER_CONTEXT=20
ENV DEFAULT_TIMEOUT=30000
ENV NAVIGATION_TIMEOUT=60000

# Network isolation (domains that are allowed)
ENV ALLOWED_DOMAINS=""
ENV BLOCKED_DOMAINS=""

# Expose the browser service port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
    CMD curl -f http://localhost:3000/health || exit 1

ENTRYPOINT ["/usr/bin/dumb-init", "--"]
CMD ["/usr/local/bin/entrypoint.sh"]
