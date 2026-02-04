"""
Main Cnidarian client for interacting with the API.
"""

from typing import Any, Optional

import httpx

from cnidarian.agents import Agent, AgentConfig, AgentsAPI
from cnidarian.memory import MemoryAPI
from cnidarian.types import (
    AuthenticationError,
    ChatResponse,
    CnidarianError,
    Message,
    MessageRole,
    NotFoundError,
    RateLimitError,
    ServerError,
    ValidationError,
)

DEFAULT_BASE_URL = "https://api.cnidarian.cloud"
DEFAULT_TIMEOUT = 30.0


class Cnidarian:
    """
    Async client for the Cnidarian API.

    Example:
        >>> async with Cnidarian(api_key="your-key") as client:
        ...     response = await client.chat("Hello!")
        ...     print(response.message.content)
    """

    def __init__(
        self,
        api_key: Optional[str] = None,
        base_url: str = DEFAULT_BASE_URL,
        timeout: float = DEFAULT_TIMEOUT,
        agent_id: Optional[str] = None,
    ):
        """
        Initialize the Cnidarian client.

        Args:
            api_key: API key for authentication. If not provided, looks for
                     CNIDARIAN_API_KEY environment variable.
            base_url: Base URL for the API. Defaults to https://api.cnidarian.cloud
            timeout: Request timeout in seconds. Defaults to 30.
            agent_id: Default agent ID to use for requests.
        """
        import os

        self.api_key = api_key or os.environ.get("CNIDARIAN_API_KEY")
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.agent_id = agent_id
        self._client: Optional[httpx.AsyncClient] = None

        # Sub-APIs
        self._agents: Optional[AgentsAPI] = None
        self._memory: Optional[MemoryAPI] = None

    async def __aenter__(self) -> "Cnidarian":
        """Enter async context manager."""
        await self._ensure_client()
        return self

    async def __aexit__(self, *args: Any) -> None:
        """Exit async context manager."""
        await self.close()

    async def _ensure_client(self) -> httpx.AsyncClient:
        """Ensure HTTP client is initialized."""
        if self._client is None:
            headers = {"Content-Type": "application/json"}
            if self.api_key:
                headers["Authorization"] = f"Bearer {self.api_key}"

            self._client = httpx.AsyncClient(
                base_url=self.base_url,
                headers=headers,
                timeout=self.timeout,
            )
        return self._client

    async def close(self) -> None:
        """Close the HTTP client."""
        if self._client:
            await self._client.aclose()
            self._client = None

    async def _request(
        self,
        method: str,
        path: str,
        json: Optional[dict[str, Any]] = None,
        params: Optional[dict[str, Any]] = None,
    ) -> dict[str, Any]:
        """Make an HTTP request to the API."""
        client = await self._ensure_client()

        try:
            response = await client.request(
                method=method,
                url=path,
                json=json,
                params=params,
            )
        except httpx.TimeoutException as e:
            raise CnidarianError(f"Request timed out: {e}") from e
        except httpx.RequestError as e:
            raise CnidarianError(f"Request failed: {e}") from e

        return self._handle_response(response)

    def _handle_response(self, response: httpx.Response) -> dict[str, Any]:
        """Handle API response and raise appropriate errors."""
        try:
            body = response.json() if response.content else {}
        except Exception:
            body = {"error": response.text}

        if response.status_code == 401:
            raise AuthenticationError(
                message=body.get("error", "Authentication failed"),
                status_code=401,
                response_body=body,
            )
        elif response.status_code == 404:
            raise NotFoundError(
                message=body.get("error", "Resource not found"),
                status_code=404,
                response_body=body,
            )
        elif response.status_code == 429:
            retry_after = response.headers.get("Retry-After")
            raise RateLimitError(
                message=body.get("error", "Rate limit exceeded"),
                status_code=429,
                response_body=body,
                retry_after=int(retry_after) if retry_after else None,
            )
        elif response.status_code == 400:
            raise ValidationError(
                message=body.get("error", "Validation error"),
                status_code=400,
                response_body=body,
            )
        elif response.status_code >= 500:
            raise ServerError(
                message=body.get("error", "Server error"),
                status_code=response.status_code,
                response_body=body,
            )
        elif response.status_code >= 400:
            raise CnidarianError(
                message=body.get("error", f"Request failed with status {response.status_code}"),
                status_code=response.status_code,
                response_body=body,
            )

        return body

    # Convenience methods

    async def chat(
        self,
        message: str,
        agent_id: Optional[str] = None,
        session_id: Optional[str] = None,
        metadata: Optional[dict[str, Any]] = None,
    ) -> ChatResponse:
        """
        Send a chat message to an agent.

        Args:
            message: The message to send.
            agent_id: Agent ID. Uses default if not provided.
            session_id: Session ID for conversation continuity.
            metadata: Optional metadata to include.

        Returns:
            ChatResponse with the agent's reply.
        """
        aid = agent_id or self.agent_id
        if not aid:
            raise ValueError("agent_id is required (set default or pass explicitly)")

        payload: dict[str, Any] = {
            "message": message,
        }
        if session_id:
            payload["session_id"] = session_id
        if metadata:
            payload["metadata"] = metadata

        result = await self._request("POST", f"/agents/{aid}/chat", json=payload)

        return ChatResponse(
            message=Message(
                role=MessageRole.ASSISTANT,
                content=result.get("content", result.get("message", "")),
                metadata=result.get("metadata", {}),
            ),
            agent_id=aid,
            session_id=result.get("session_id", ""),
            usage=result.get("usage"),
            metadata=result.get("metadata", {}),
        )

    @property
    def agents(self) -> AgentsAPI:
        """Access agent management API."""
        if self._agents is None:
            self._agents = AgentsAPI(self)
        return self._agents

    @property
    def memory(self) -> MemoryAPI:
        """Access memory API."""
        if self._memory is None:
            self._memory = MemoryAPI(self)
        return self._memory


class CnidarianSync:
    """
    Synchronous wrapper for the Cnidarian client.

    Example:
        >>> client = CnidarianSync(api_key="your-key")
        >>> response = client.chat("Hello!")
        >>> print(response.message.content)
    """

    def __init__(
        self,
        api_key: Optional[str] = None,
        base_url: str = DEFAULT_BASE_URL,
        timeout: float = DEFAULT_TIMEOUT,
        agent_id: Optional[str] = None,
    ):
        """Initialize synchronous client."""
        import os

        self.api_key = api_key or os.environ.get("CNIDARIAN_API_KEY")
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.agent_id = agent_id
        self._client: Optional[httpx.Client] = None

    def __enter__(self) -> "CnidarianSync":
        """Enter context manager."""
        self._ensure_client()
        return self

    def __exit__(self, *args: Any) -> None:
        """Exit context manager."""
        self.close()

    def _ensure_client(self) -> httpx.Client:
        """Ensure HTTP client is initialized."""
        if self._client is None:
            headers = {"Content-Type": "application/json"}
            if self.api_key:
                headers["Authorization"] = f"Bearer {self.api_key}"

            self._client = httpx.Client(
                base_url=self.base_url,
                headers=headers,
                timeout=self.timeout,
            )
        return self._client

    def close(self) -> None:
        """Close the HTTP client."""
        if self._client:
            self._client.close()
            self._client = None

    def _request(
        self,
        method: str,
        path: str,
        json: Optional[dict[str, Any]] = None,
        params: Optional[dict[str, Any]] = None,
    ) -> dict[str, Any]:
        """Make an HTTP request to the API."""
        client = self._ensure_client()

        try:
            response = client.request(
                method=method,
                url=path,
                json=json,
                params=params,
            )
        except httpx.TimeoutException as e:
            raise CnidarianError(f"Request timed out: {e}") from e
        except httpx.RequestError as e:
            raise CnidarianError(f"Request failed: {e}") from e

        return self._handle_response(response)

    def _handle_response(self, response: httpx.Response) -> dict[str, Any]:
        """Handle API response (same logic as async client)."""
        try:
            body = response.json() if response.content else {}
        except Exception:
            body = {"error": response.text}

        if response.status_code == 401:
            raise AuthenticationError(
                message=body.get("error", "Authentication failed"),
                status_code=401,
                response_body=body,
            )
        elif response.status_code == 404:
            raise NotFoundError(
                message=body.get("error", "Resource not found"),
                status_code=404,
                response_body=body,
            )
        elif response.status_code == 429:
            retry_after = response.headers.get("Retry-After")
            raise RateLimitError(
                message=body.get("error", "Rate limit exceeded"),
                status_code=429,
                response_body=body,
                retry_after=int(retry_after) if retry_after else None,
            )
        elif response.status_code == 400:
            raise ValidationError(
                message=body.get("error", "Validation error"),
                status_code=400,
                response_body=body,
            )
        elif response.status_code >= 500:
            raise ServerError(
                message=body.get("error", "Server error"),
                status_code=response.status_code,
                response_body=body,
            )
        elif response.status_code >= 400:
            raise CnidarianError(
                message=body.get("error", f"Request failed with status {response.status_code}"),
                status_code=response.status_code,
                response_body=body,
            )

        return body

    def chat(
        self,
        message: str,
        agent_id: Optional[str] = None,
        session_id: Optional[str] = None,
        metadata: Optional[dict[str, Any]] = None,
    ) -> ChatResponse:
        """
        Send a chat message to an agent (synchronous).

        Args:
            message: The message to send.
            agent_id: Agent ID. Uses default if not provided.
            session_id: Session ID for conversation continuity.
            metadata: Optional metadata to include.

        Returns:
            ChatResponse with the agent's reply.
        """
        aid = agent_id or self.agent_id
        if not aid:
            raise ValueError("agent_id is required (set default or pass explicitly)")

        payload: dict[str, Any] = {
            "message": message,
        }
        if session_id:
            payload["session_id"] = session_id
        if metadata:
            payload["metadata"] = metadata

        result = self._request("POST", f"/agents/{aid}/chat", json=payload)

        return ChatResponse(
            message=Message(
                role=MessageRole.ASSISTANT,
                content=result.get("content", result.get("message", "")),
                metadata=result.get("metadata", {}),
            ),
            agent_id=aid,
            session_id=result.get("session_id", ""),
            usage=result.get("usage"),
            metadata=result.get("metadata", {}),
        )
