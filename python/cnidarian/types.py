"""
Type definitions for the Cnidarian Python SDK.
"""

from datetime import datetime
from enum import Enum
from typing import Any, Optional

from pydantic import BaseModel, Field


class MessageRole(str, Enum):
    """Role of a message in a conversation."""

    USER = "user"
    ASSISTANT = "assistant"
    SYSTEM = "system"
    TOOL = "tool"


class AgentStatus(str, Enum):
    """Status of an agent."""

    IDLE = "idle"
    BUSY = "busy"
    ERROR = "error"
    OFFLINE = "offline"


class Message(BaseModel):
    """A message in a conversation."""

    role: MessageRole
    content: str
    name: Optional[str] = None
    tool_call_id: Optional[str] = None
    metadata: dict[str, Any] = Field(default_factory=dict)
    created_at: Optional[datetime] = None


class ChatResponse(BaseModel):
    """Response from a chat request."""

    message: Message
    agent_id: str
    session_id: str
    usage: Optional[dict[str, int]] = None
    metadata: dict[str, Any] = Field(default_factory=dict)


class ToolCall(BaseModel):
    """A tool call made by an agent."""

    id: str
    name: str
    arguments: dict[str, Any]


class ToolResult(BaseModel):
    """Result of a tool execution."""

    tool_call_id: str
    content: str
    is_error: bool = False


# Errors


class CnidarianError(Exception):
    """Base exception for Cnidarian SDK errors."""

    def __init__(
        self,
        message: str,
        status_code: Optional[int] = None,
        response_body: Optional[dict[str, Any]] = None,
    ):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.response_body = response_body


class AuthenticationError(CnidarianError):
    """Raised when authentication fails (401)."""

    pass


class RateLimitError(CnidarianError):
    """Raised when rate limit is exceeded (429)."""

    def __init__(
        self,
        message: str,
        retry_after: Optional[int] = None,
        **kwargs: Any,
    ):
        super().__init__(message, **kwargs)
        self.retry_after = retry_after


class NotFoundError(CnidarianError):
    """Raised when a resource is not found (404)."""

    pass


class ValidationError(CnidarianError):
    """Raised when request validation fails (400)."""

    pass


class ServerError(CnidarianError):
    """Raised when the server returns an error (5xx)."""

    pass
