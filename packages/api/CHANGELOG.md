# Changelog

All notable changes to @cnidarian/api will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-02-03

### Added

- Initial release
- Express REST API for agent management
- WebSocket support for real-time streaming
- Agent CRUD operations
- Session management
- API key management with AES-256-GCM encryption
- Startup secret validation
- Helmet security headers
- CORS configuration
- Privy authentication provider
- Rebranded from @jellyfish/api to @cnidarian/api

### Security

- Removed hardcoded secrets
- Replaced XOR encryption with AES-256-GCM
- Added startup validation for required secrets
