"""Tests for agent management."""

import pytest
from pytest_httpx import HTTPXMock

from cnidarian import Cnidarian, Agent, AgentConfig, AgentStatus


class TestAgentsAPI:
    """Tests for the agents API."""

    @pytest.mark.asyncio
    async def test_list_agents(self, httpx_mock: HTTPXMock) -> None:
        """Test listing agents."""
        httpx_mock.add_response(
            method="GET",
            url="https://api.cnidarian.cloud/agents?limit=50&offset=0",
            json={
                "agents": [
                    {
                        "id": "agent-1",
                        "name": "Test Agent",
                        "status": "idle",
                        "model": "qwen2.5:72b",
                    },
                    {
                        "id": "agent-2",
                        "name": "Another Agent",
                        "status": "busy",
                        "model": "gpt-4",
                    },
                ]
            },
        )

        async with Cnidarian(api_key="test-key") as client:
            agents = await client.agents.list()

        assert len(agents) == 2
        assert agents[0].id == "agent-1"
        assert agents[0].name == "Test Agent"
        assert agents[0].status == AgentStatus.IDLE
        assert agents[1].id == "agent-2"
        assert agents[1].status == AgentStatus.BUSY

    @pytest.mark.asyncio
    async def test_get_agent(self, httpx_mock: HTTPXMock) -> None:
        """Test getting a specific agent."""
        httpx_mock.add_response(
            method="GET",
            url="https://api.cnidarian.cloud/agents/agent-1",
            json={
                "id": "agent-1",
                "name": "Test Agent",
                "persona": "A helpful assistant",
                "model": "qwen2.5:72b",
                "status": "idle",
                "tools": ["web_search", "code_execute"],
            },
        )

        async with Cnidarian(api_key="test-key") as client:
            agent = await client.agents.get("agent-1")

        assert isinstance(agent, Agent)
        assert agent.id == "agent-1"
        assert agent.persona == "A helpful assistant"
        assert "web_search" in agent.tools

    @pytest.mark.asyncio
    async def test_create_agent(self, httpx_mock: HTTPXMock) -> None:
        """Test creating an agent."""
        httpx_mock.add_response(
            method="POST",
            url="https://api.cnidarian.cloud/agents",
            json={
                "id": "new-agent",
                "name": "New Agent",
                "persona": "A coding expert",
                "model": "qwen2.5:72b",
                "status": "idle",
            },
        )

        async with Cnidarian(api_key="test-key") as client:
            agent = await client.agents.create(
                AgentConfig(
                    name="New Agent",
                    persona="A coding expert",
                )
            )

        assert agent.id == "new-agent"
        assert agent.name == "New Agent"
        assert agent.persona == "A coding expert"

    @pytest.mark.asyncio
    async def test_update_agent(self, httpx_mock: HTTPXMock) -> None:
        """Test updating an agent."""
        httpx_mock.add_response(
            method="PUT",
            url="https://api.cnidarian.cloud/agents/agent-1",
            json={
                "id": "agent-1",
                "name": "Updated Name",
                "persona": "Updated persona",
                "model": "gpt-4",
                "status": "idle",
            },
        )

        async with Cnidarian(api_key="test-key") as client:
            agent = await client.agents.update(
                "agent-1",
                AgentConfig(
                    name="Updated Name",
                    persona="Updated persona",
                    model="gpt-4",
                ),
            )

        assert agent.name == "Updated Name"
        assert agent.model == "gpt-4"

    @pytest.mark.asyncio
    async def test_delete_agent(self, httpx_mock: HTTPXMock) -> None:
        """Test deleting an agent."""
        httpx_mock.add_response(
            method="DELETE",
            url="https://api.cnidarian.cloud/agents/agent-1",
            json={"success": True},
        )

        async with Cnidarian(api_key="test-key") as client:
            # Should not raise
            await client.agents.delete("agent-1")

    @pytest.mark.asyncio
    async def test_list_agents_with_status_filter(self, httpx_mock: HTTPXMock) -> None:
        """Test listing agents with status filter."""
        httpx_mock.add_response(
            method="GET",
            url="https://api.cnidarian.cloud/agents?limit=50&offset=0&status=idle",
            json={"agents": []},
        )

        async with Cnidarian(api_key="test-key") as client:
            agents = await client.agents.list(status=AgentStatus.IDLE)

        assert agents == []
