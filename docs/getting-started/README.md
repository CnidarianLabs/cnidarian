# Getting Started

Welcome to Cnidarian! This guide will help you set up your development environment and create your first AI agent.

## Prerequisites

Before you begin, ensure you have:

- **Node.js 20+** - JavaScript runtime
- **pnpm 9.x** - Package manager
- **Docker** - For PostgreSQL and other services
- **Git** - Version control

## Overview

Cnidarian is organized as a monorepo with the following packages:

| Package | Description |
|---------|-------------|
| `@cnidarian/core` | Shared types and schemas |
| `@cnidarian/memory` | PostgreSQL + pgvector storage |
| `@cnidarian/orchestrator` | LangGraph-style workflows |
| `@cnidarian/gateway` | Multi-channel message bridge |
| `@cnidarian/browser` | Playwright browser automation |
| `@cnidarian/ide` | Code-server workspace management |
| `@cnidarian/api` | REST + WebSocket API |
| `@cnidarian/auth` | Web3 authentication (Wagmi) |

## Next Steps

1. [Installation](installation.md) - Set up your development environment
2. [Quick Start](quickstart.md) - Run the example application
3. [First Agent](first-agent.md) - Create and configure your first agent
