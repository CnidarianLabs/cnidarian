"""
Memory operations for the Cnidarian SDK.
"""

from datetime import datetime
from enum import Enum
from typing import TYPE_CHECKING, Any, Optional

from pydantic import BaseModel, Field

if TYPE_CHECKING:
    from cnidarian.client import Cnidarian


class MemoryTier(str, Enum):
    """Memory tier classification."""

    SHORT_TERM = "short_term"
    LONG_TERM = "long_term"
    EPISODIC = "episodic"
    SEMANTIC = "semantic"


class Memory(BaseModel):
    """A memory entry."""

    id: str
    agent_id: str
    content: str
    tier: MemoryTier = MemoryTier.SHORT_TERM
    embedding: Optional[list[float]] = None
    metadata: dict[str, Any] = Field(default_factory=dict)
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class SearchResult(BaseModel):
    """A search result with similarity score."""

    memory: Memory
    score: float
    highlights: list[str] = Field(default_factory=list)


class MemoryAPI:
    """
    Memory operations API.

    Example:
        >>> async with Cnidarian(api_key="key") as client:
        ...     # Store a memory
        ...     memory = await client.memory.store(
        ...         agent_id="agent-1",
        ...         content="User prefers TypeScript",
        ...         metadata={"category": "preference"}
        ...     )
        ...
        ...     # Search memories
        ...     results = await client.memory.search(
        ...         agent_id="agent-1",
        ...         query="programming preferences",
        ...         limit=5
        ...     )
        ...
        ...     # Delete a memory
        ...     await client.memory.delete("memory-id")
    """

    def __init__(self, client: "Cnidarian"):
        self._client = client

    async def store(
        self,
        agent_id: str,
        content: str,
        tier: MemoryTier = MemoryTier.SHORT_TERM,
        metadata: Optional[dict[str, Any]] = None,
    ) -> Memory:
        """
        Store a new memory.

        Args:
            agent_id: The agent's ID.
            content: The memory content.
            tier: Memory tier classification.
            metadata: Optional metadata.

        Returns:
            The created memory.
        """
        payload: dict[str, Any] = {
            "agent_id": agent_id,
            "content": content,
            "tier": tier.value,
        }
        if metadata:
            payload["metadata"] = metadata

        result = await self._client._request("POST", "/memories", json=payload)
        return Memory(**result)

    async def get(self, memory_id: str) -> Memory:
        """
        Get a specific memory by ID.

        Args:
            memory_id: The memory's ID.

        Returns:
            The memory.

        Raises:
            NotFoundError: If memory doesn't exist.
        """
        result = await self._client._request("GET", f"/memories/{memory_id}")
        return Memory(**result)

    async def search(
        self,
        agent_id: str,
        query: str,
        limit: int = 10,
        tier: Optional[MemoryTier] = None,
        threshold: float = 0.7,
    ) -> list[SearchResult]:
        """
        Search memories using semantic similarity.

        Args:
            agent_id: The agent's ID.
            query: Search query.
            limit: Maximum number of results.
            tier: Filter by memory tier.
            threshold: Minimum similarity threshold (0-1).

        Returns:
            List of search results with similarity scores.
        """
        params: dict[str, Any] = {
            "agent_id": agent_id,
            "query": query,
            "limit": limit,
            "threshold": threshold,
        }
        if tier:
            params["tier"] = tier.value

        result = await self._client._request("GET", "/memories/search", params=params)
        results_data = result.get("results", result if isinstance(result, list) else [])

        return [
            SearchResult(
                memory=Memory(**r.get("memory", r)),
                score=r.get("score", r.get("similarity", 0.0)),
                highlights=r.get("highlights", []),
            )
            for r in results_data
        ]

    async def list(
        self,
        agent_id: str,
        limit: int = 50,
        offset: int = 0,
        tier: Optional[MemoryTier] = None,
    ) -> list[Memory]:
        """
        List memories for an agent.

        Args:
            agent_id: The agent's ID.
            limit: Maximum number of memories to return.
            offset: Number of memories to skip.
            tier: Filter by memory tier.

        Returns:
            List of memories.
        """
        params: dict[str, Any] = {
            "agent_id": agent_id,
            "limit": limit,
            "offset": offset,
        }
        if tier:
            params["tier"] = tier.value

        result = await self._client._request("GET", "/memories", params=params)
        memories_data = result.get("memories", result if isinstance(result, list) else [])

        return [Memory(**m) for m in memories_data]

    async def delete(self, memory_id: str) -> None:
        """
        Delete a memory.

        Args:
            memory_id: The memory's ID.
        """
        await self._client._request("DELETE", f"/memories/{memory_id}")

    async def clear(self, agent_id: str, tier: Optional[MemoryTier] = None) -> int:
        """
        Clear all memories for an agent.

        Args:
            agent_id: The agent's ID.
            tier: Only clear memories of this tier (optional).

        Returns:
            Number of memories deleted.
        """
        params: dict[str, Any] = {"agent_id": agent_id}
        if tier:
            params["tier"] = tier.value

        result = await self._client._request("DELETE", "/memories/clear", params=params)
        return result.get("deleted", 0)
