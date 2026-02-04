"""Tests for the Cnidarian client."""

import pytest
from pytest_httpx import HTTPXMock

from cnidarian import (
    Cnidarian,
    CnidarianSync,
    ChatResponse,
    AuthenticationError,
    NotFoundError,
    RateLimitError,
)


class TestCnidarianAsync:
    """Tests for the async Cnidarian client."""

    @pytest.mark.asyncio
    async def test_chat_success(self, httpx_mock: HTTPXMock) -> None:
        """Test successful chat request."""
        httpx_mock.add_response(
            method="POST",
            url="https://api.cnidarian.cloud/agents/agent-1/chat",
            json={
                "content": "Hello! I'm here to help.",
                "session_id": "session-123",
                "metadata": {},
            },
        )

        async with Cnidarian(api_key="test-key") as client:
            response = await client.chat("Hello!", agent_id="agent-1")

        assert isinstance(response, ChatResponse)
        assert response.message.content == "Hello! I'm here to help."
        assert response.agent_id == "agent-1"
        assert response.session_id == "session-123"

    @pytest.mark.asyncio
    async def test_chat_with_default_agent(self, httpx_mock: HTTPXMock) -> None:
        """Test chat with default agent ID."""
        httpx_mock.add_response(
            method="POST",
            url="https://api.cnidarian.cloud/agents/default-agent/chat",
            json={"content": "Response", "session_id": "s1"},
        )

        async with Cnidarian(api_key="test-key", agent_id="default-agent") as client:
            response = await client.chat("Hello!")

        assert response.agent_id == "default-agent"

    @pytest.mark.asyncio
    async def test_chat_without_agent_id_raises(self) -> None:
        """Test that chat without agent_id raises ValueError."""
        async with Cnidarian(api_key="test-key") as client:
            with pytest.raises(ValueError, match="agent_id is required"):
                await client.chat("Hello!")

    @pytest.mark.asyncio
    async def test_authentication_error(self, httpx_mock: HTTPXMock) -> None:
        """Test authentication error handling."""
        httpx_mock.add_response(
            method="POST",
            url="https://api.cnidarian.cloud/agents/agent-1/chat",
            status_code=401,
            json={"error": "Invalid API key"},
        )

        async with Cnidarian(api_key="bad-key") as client:
            with pytest.raises(AuthenticationError) as exc_info:
                await client.chat("Hello!", agent_id="agent-1")

        assert exc_info.value.status_code == 401
        assert "Invalid API key" in exc_info.value.message

    @pytest.mark.asyncio
    async def test_not_found_error(self, httpx_mock: HTTPXMock) -> None:
        """Test not found error handling."""
        httpx_mock.add_response(
            method="POST",
            url="https://api.cnidarian.cloud/agents/nonexistent/chat",
            status_code=404,
            json={"error": "Agent not found"},
        )

        async with Cnidarian(api_key="test-key") as client:
            with pytest.raises(NotFoundError) as exc_info:
                await client.chat("Hello!", agent_id="nonexistent")

        assert exc_info.value.status_code == 404

    @pytest.mark.asyncio
    async def test_rate_limit_error(self, httpx_mock: HTTPXMock) -> None:
        """Test rate limit error handling."""
        httpx_mock.add_response(
            method="POST",
            url="https://api.cnidarian.cloud/agents/agent-1/chat",
            status_code=429,
            headers={"Retry-After": "60"},
            json={"error": "Rate limit exceeded"},
        )

        async with Cnidarian(api_key="test-key") as client:
            with pytest.raises(RateLimitError) as exc_info:
                await client.chat("Hello!", agent_id="agent-1")

        assert exc_info.value.status_code == 429
        assert exc_info.value.retry_after == 60

    @pytest.mark.asyncio
    async def test_custom_base_url(self, httpx_mock: HTTPXMock) -> None:
        """Test custom base URL."""
        httpx_mock.add_response(
            method="POST",
            url="https://custom.example.com/agents/agent-1/chat",
            json={"content": "Hello", "session_id": "s1"},
        )

        async with Cnidarian(
            api_key="test-key",
            base_url="https://custom.example.com",
        ) as client:
            response = await client.chat("Hello!", agent_id="agent-1")

        assert response.message.content == "Hello"


class TestCnidarianSync:
    """Tests for the synchronous Cnidarian client."""

    def test_chat_success(self, httpx_mock: HTTPXMock) -> None:
        """Test successful synchronous chat request."""
        httpx_mock.add_response(
            method="POST",
            url="https://api.cnidarian.cloud/agents/agent-1/chat",
            json={
                "content": "Hello from sync!",
                "session_id": "session-456",
            },
        )

        with CnidarianSync(api_key="test-key") as client:
            response = client.chat("Hello!", agent_id="agent-1")

        assert isinstance(response, ChatResponse)
        assert response.message.content == "Hello from sync!"

    def test_chat_without_agent_id_raises(self) -> None:
        """Test that sync chat without agent_id raises ValueError."""
        with CnidarianSync(api_key="test-key") as client:
            with pytest.raises(ValueError, match="agent_id is required"):
                client.chat("Hello!")
