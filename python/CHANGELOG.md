# Changelog

All notable changes to the Cnidarian Python SDK will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-02-03

### Added

- Initial release of the Cnidarian Python SDK
- Async client (`Cnidarian`) with httpx
- Synchronous wrapper (`CnidarianSync`)
- Agent management API (`client.agents`)
  - List, create, get, update, delete agents
- Memory operations API (`client.memory`)
  - Store, search, list, delete memories
  - Semantic search with similarity scores
- Full type hints with py.typed marker
- Pydantic models for all data types
- Error handling with specific exception classes
  - `AuthenticationError` (401)
  - `RateLimitError` (429)
  - `NotFoundError` (404)
  - `ValidationError` (400)
  - `ServerError` (5xx)
