# Jellyfish IDE Container
# Based on code-server for VS Code in the browser
#
# Features:
# - VS Code in browser via code-server
# - Pre-installed extensions for TypeScript, Python, ESLint
# - Node.js, Python, Git pre-installed
# - Sandboxed workspace per agent
# - Health checks and graceful shutdown

FROM codercom/code-server:4.96.4

# Switch to root for installation
USER root

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    # Build tools
    build-essential \
    # Git for version control
    git \
    # Python for Python projects
    python3 \
    python3-pip \
    python3-venv \
    # Node.js (already in base, but ensure latest LTS)
    curl \
    # Network tools for debugging
    iputils-ping \
    dnsutils \
    # Process management
    procps \
    # File utilities
    tree \
    jq \
    # Clean up
    && rm -rf /var/lib/apt/lists/*

# Install Node.js LTS via nvm
ENV NVM_DIR=/usr/local/nvm
ENV NODE_VERSION=20.18.0
RUN mkdir -p $NVM_DIR \
    && curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash \
    && . $NVM_DIR/nvm.sh \
    && nvm install $NODE_VERSION \
    && nvm alias default $NODE_VERSION \
    && nvm use default

ENV PATH=$NVM_DIR/versions/node/v$NODE_VERSION/bin:$PATH

# Install global npm packages
RUN npm install -g \
    pnpm@9 \
    typescript \
    tsx \
    vitest \
    eslint \
    prettier

# Install Python packages (--break-system-packages for PEP 668 compliance)
RUN pip3 install --no-cache-dir --break-system-packages \
    fastapi \
    uvicorn \
    pytest \
    black \
    ruff

# Create workspace directory
RUN mkdir -p /workspace && chown -R coder:coder /workspace

# Pre-install VS Code extensions
USER coder

# TypeScript/JavaScript
RUN code-server --install-extension ms-vscode.vscode-typescript-next \
    && code-server --install-extension dbaeumer.vscode-eslint \
    && code-server --install-extension esbenp.prettier-vscode

# Python
RUN code-server --install-extension ms-python.python \
    && code-server --install-extension ms-python.black-formatter

# Git
RUN code-server --install-extension eamodio.gitlens

# Themes and productivity
RUN code-server --install-extension PKief.material-icon-theme \
    && code-server --install-extension formulahendry.auto-rename-tag

# Copy default settings
COPY --chown=coder:coder settings.json /home/coder/.local/share/code-server/User/settings.json

# Environment variables
ENV SHELL=/bin/bash
ENV HOME=/home/coder
ENV WORKSPACE_DIR=/workspace

# Default workspace directory
WORKDIR /workspace

# Expose code-server port
EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
    CMD curl -f http://localhost:8080/healthz || exit 1

# Entrypoint script for dynamic configuration
COPY --chown=coder:coder entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["--bind-addr", "0.0.0.0:8080", "--auth", "none", "--disable-telemetry", "/workspace"]
