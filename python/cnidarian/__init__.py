"""
Cnidarian - Python client for Cnidarian AI agents.

This package provides a Python interface to interact with Cnidarian AI agents
via the REST API at cnidarian.cloud or a self-hosted instance.

Example:
    >>> from cnidarian import Cnidarian
    >>> client = Cnidarian(api_key="your-api-key")
    >>> response = await client.chat("Hello, agent!")
    >>> print(response.content)
"""

from cnidarian.client import Cnidarian, CnidarianSync
from cnidarian.agents import Agent, AgentConfig
from cnidarian.memory import Memory, MemoryTier, SearchResult
from cnidarian.types import (
    Message,
    MessageRole,
    ChatResponse,
    AgentStatus,
    CnidarianError,
    AuthenticationError,
    RateLimitError,
    NotFoundError,
)

__version__ = "0.1.0"
__all__ = [
    # Main clients
    "Cnidarian",
    "CnidarianSync",
    # Agents
    "Agent",
    "AgentConfig",
    "AgentStatus",
    # Memory
    "Memory",
    "MemoryTier",
    "SearchResult",
    # Types
    "Message",
    "MessageRole",
    "ChatResponse",
    # Errors
    "CnidarianError",
    "AuthenticationError",
    "RateLimitError",
    "NotFoundError",
]
