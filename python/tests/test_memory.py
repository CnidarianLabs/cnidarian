"""Tests for memory operations."""

import pytest
from pytest_httpx import HTTPXMock

from cnidarian import Cnidarian, Memory, MemoryTier, SearchResult


class TestMemoryAPI:
    """Tests for the memory API."""

    @pytest.mark.asyncio
    async def test_store_memory(self, httpx_mock: HTTPXMock) -> None:
        """Test storing a memory."""
        httpx_mock.add_response(
            method="POST",
            url="https://api.cnidarian.cloud/memories",
            json={
                "id": "mem-1",
                "agent_id": "agent-1",
                "content": "User prefers TypeScript",
                "tier": "long_term",
                "metadata": {"category": "preference"},
            },
        )

        async with Cnidarian(api_key="test-key") as client:
            memory = await client.memory.store(
                agent_id="agent-1",
                content="User prefers TypeScript",
                tier=MemoryTier.LONG_TERM,
                metadata={"category": "preference"},
            )

        assert isinstance(memory, Memory)
        assert memory.id == "mem-1"
        assert memory.content == "User prefers TypeScript"
        assert memory.tier == MemoryTier.LONG_TERM

    @pytest.mark.asyncio
    async def test_get_memory(self, httpx_mock: HTTPXMock) -> None:
        """Test getting a specific memory."""
        httpx_mock.add_response(
            method="GET",
            url="https://api.cnidarian.cloud/memories/mem-1",
            json={
                "id": "mem-1",
                "agent_id": "agent-1",
                "content": "Some memory content",
                "tier": "short_term",
            },
        )

        async with Cnidarian(api_key="test-key") as client:
            memory = await client.memory.get("mem-1")

        assert memory.id == "mem-1"
        assert memory.content == "Some memory content"

    @pytest.mark.asyncio
    async def test_search_memories(self, httpx_mock: HTTPXMock) -> None:
        """Test searching memories."""
        httpx_mock.add_response(
            method="GET",
            url="https://api.cnidarian.cloud/memories/search?agent_id=agent-1&query=typescript&limit=5&threshold=0.7",
            json={
                "results": [
                    {
                        "memory": {
                            "id": "mem-1",
                            "agent_id": "agent-1",
                            "content": "User prefers TypeScript",
                            "tier": "long_term",
                        },
                        "score": 0.95,
                        "highlights": ["TypeScript"],
                    },
                    {
                        "memory": {
                            "id": "mem-2",
                            "agent_id": "agent-1",
                            "content": "TypeScript is a typed superset of JavaScript",
                            "tier": "semantic",
                        },
                        "score": 0.82,
                        "highlights": ["TypeScript", "JavaScript"],
                    },
                ]
            },
        )

        async with Cnidarian(api_key="test-key") as client:
            results = await client.memory.search(
                agent_id="agent-1",
                query="typescript",
                limit=5,
            )

        assert len(results) == 2
        assert all(isinstance(r, SearchResult) for r in results)
        assert results[0].score == 0.95
        assert results[0].memory.content == "User prefers TypeScript"
        assert "TypeScript" in results[0].highlights

    @pytest.mark.asyncio
    async def test_list_memories(self, httpx_mock: HTTPXMock) -> None:
        """Test listing memories."""
        httpx_mock.add_response(
            method="GET",
            url="https://api.cnidarian.cloud/memories?agent_id=agent-1&limit=50&offset=0",
            json={
                "memories": [
                    {
                        "id": "mem-1",
                        "agent_id": "agent-1",
                        "content": "Memory 1",
                        "tier": "short_term",
                    },
                    {
                        "id": "mem-2",
                        "agent_id": "agent-1",
                        "content": "Memory 2",
                        "tier": "long_term",
                    },
                ]
            },
        )

        async with Cnidarian(api_key="test-key") as client:
            memories = await client.memory.list(agent_id="agent-1")

        assert len(memories) == 2
        assert all(isinstance(m, Memory) for m in memories)

    @pytest.mark.asyncio
    async def test_delete_memory(self, httpx_mock: HTTPXMock) -> None:
        """Test deleting a memory."""
        httpx_mock.add_response(
            method="DELETE",
            url="https://api.cnidarian.cloud/memories/mem-1",
            json={"success": True},
        )

        async with Cnidarian(api_key="test-key") as client:
            # Should not raise
            await client.memory.delete("mem-1")

    @pytest.mark.asyncio
    async def test_clear_memories(self, httpx_mock: HTTPXMock) -> None:
        """Test clearing all memories for an agent."""
        httpx_mock.add_response(
            method="DELETE",
            url="https://api.cnidarian.cloud/memories/clear?agent_id=agent-1",
            json={"deleted": 10},
        )

        async with Cnidarian(api_key="test-key") as client:
            deleted = await client.memory.clear(agent_id="agent-1")

        assert deleted == 10

    @pytest.mark.asyncio
    async def test_search_with_tier_filter(self, httpx_mock: HTTPXMock) -> None:
        """Test searching with tier filter."""
        httpx_mock.add_response(
            method="GET",
            url="https://api.cnidarian.cloud/memories/search?agent_id=agent-1&query=test&limit=10&threshold=0.7&tier=long_term",
            json={"results": []},
        )

        async with Cnidarian(api_key="test-key") as client:
            results = await client.memory.search(
                agent_id="agent-1",
                query="test",
                tier=MemoryTier.LONG_TERM,
            )

        assert results == []
