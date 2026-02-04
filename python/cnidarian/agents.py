"""
Agent management for the Cnidarian SDK.
"""

from datetime import datetime
from typing import TYPE_CHECKING, Any, Optional

from pydantic import BaseModel, Field

from cnidarian.types import AgentStatus

if TYPE_CHECKING:
    from cnidarian.client import Cnidarian


class AgentConfig(BaseModel):
    """Configuration for creating or updating an agent."""

    name: str
    persona: Optional[str] = None
    model: str = "qwen2.5:72b"
    system_prompt: Optional[str] = None
    tools: list[str] = Field(default_factory=list)
    metadata: dict[str, Any] = Field(default_factory=dict)


class Agent(BaseModel):
    """An AI agent."""

    id: str
    name: str
    persona: Optional[str] = None
    model: str = "qwen2.5:72b"
    system_prompt: Optional[str] = None
    tools: list[str] = Field(default_factory=list)
    status: AgentStatus = AgentStatus.IDLE
    owner_id: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    metadata: dict[str, Any] = Field(default_factory=dict)


class AgentsAPI:
    """
    Agent management API.

    Example:
        >>> async with Cnidarian(api_key="key") as client:
        ...     # List all agents
        ...     agents = await client.agents.list()
        ...
        ...     # Create a new agent
        ...     agent = await client.agents.create(
        ...         AgentConfig(name="My Agent", persona="helpful assistant")
        ...     )
        ...
        ...     # Get a specific agent
        ...     agent = await client.agents.get("agent-id")
        ...
        ...     # Delete an agent
        ...     await client.agents.delete("agent-id")
    """

    def __init__(self, client: "Cnidarian"):
        self._client = client

    async def list(
        self,
        limit: int = 50,
        offset: int = 0,
        status: Optional[AgentStatus] = None,
    ) -> list[Agent]:
        """
        List all agents.

        Args:
            limit: Maximum number of agents to return.
            offset: Number of agents to skip.
            status: Filter by agent status.

        Returns:
            List of agents.
        """
        params: dict[str, Any] = {"limit": limit, "offset": offset}
        if status:
            params["status"] = status.value

        result = await self._client._request("GET", "/agents", params=params)
        agents_data = result.get("agents", result if isinstance(result, list) else [])

        return [Agent(**agent) for agent in agents_data]

    async def get(self, agent_id: str) -> Agent:
        """
        Get a specific agent by ID.

        Args:
            agent_id: The agent's ID.

        Returns:
            The agent.

        Raises:
            NotFoundError: If agent doesn't exist.
        """
        result = await self._client._request("GET", f"/agents/{agent_id}")
        return Agent(**result)

    async def create(self, config: AgentConfig) -> Agent:
        """
        Create a new agent.

        Args:
            config: Agent configuration.

        Returns:
            The created agent.
        """
        result = await self._client._request(
            "POST",
            "/agents",
            json=config.model_dump(exclude_none=True),
        )
        return Agent(**result)

    async def update(self, agent_id: str, config: AgentConfig) -> Agent:
        """
        Update an existing agent.

        Args:
            agent_id: The agent's ID.
            config: New agent configuration.

        Returns:
            The updated agent.
        """
        result = await self._client._request(
            "PUT",
            f"/agents/{agent_id}",
            json=config.model_dump(exclude_none=True),
        )
        return Agent(**result)

    async def delete(self, agent_id: str) -> None:
        """
        Delete an agent.

        Args:
            agent_id: The agent's ID.
        """
        await self._client._request("DELETE", f"/agents/{agent_id}")

    async def chat(
        self,
        agent_id: str,
        message: str,
        session_id: Optional[str] = None,
        metadata: Optional[dict[str, Any]] = None,
    ) -> dict[str, Any]:
        """
        Send a chat message to an agent.

        Args:
            agent_id: The agent's ID.
            message: The message to send.
            session_id: Optional session ID for conversation continuity.
            metadata: Optional metadata.

        Returns:
            Chat response.
        """
        payload: dict[str, Any] = {"message": message}
        if session_id:
            payload["session_id"] = session_id
        if metadata:
            payload["metadata"] = metadata

        return await self._client._request("POST", f"/agents/{agent_id}/chat", json=payload)
