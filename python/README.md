# Cnidarian Python SDK

Python client for [Cnidarian](https://cnidarian.org) AI agents.

## Installation

```bash
pip install cnidarian
```

## Quick Start

### Async Usage (Recommended)

```python
import asyncio
from cnidarian import Cnidarian

async def main():
    async with Cnidarian(api_key="your-api-key") as client:
        # Chat with an agent
        response = await client.chat(
            message="Hello! What can you help me with?",
            agent_id="your-agent-id"
        )
        print(response.message.content)

asyncio.run(main())
```

### Synchronous Usage

```python
from cnidarian import CnidarianSync

with CnidarianSync(api_key="your-api-key") as client:
    response = client.chat(
        message="Hello!",
        agent_id="your-agent-id"
    )
    print(response.message.content)
```

## Features

### Agent Management

```python
from cnidarian import Cnidarian, AgentConfig

async with Cnidarian(api_key="key") as client:
    # List all agents
    agents = await client.agents.list()

    # Create a new agent
    agent = await client.agents.create(AgentConfig(
        name="My Assistant",
        persona="A helpful coding assistant",
        model="qwen2.5:72b"
    ))

    # Get a specific agent
    agent = await client.agents.get("agent-id")

    # Update an agent
    agent = await client.agents.update("agent-id", AgentConfig(
        name="Updated Name"
    ))

    # Delete an agent
    await client.agents.delete("agent-id")
```

### Memory Operations

```python
from cnidarian import Cnidarian, MemoryTier

async with Cnidarian(api_key="key") as client:
    # Store a memory
    memory = await client.memory.store(
        agent_id="agent-1",
        content="User prefers TypeScript over JavaScript",
        tier=MemoryTier.LONG_TERM,
        metadata={"category": "preference"}
    )

    # Search memories (semantic search)
    results = await client.memory.search(
        agent_id="agent-1",
        query="programming language preferences",
        limit=5
    )
    for result in results:
        print(f"{result.score:.2f}: {result.memory.content}")

    # List all memories
    memories = await client.memory.list(agent_id="agent-1")

    # Delete a memory
    await client.memory.delete("memory-id")
```

## Configuration

### Environment Variables

```bash
export CNIDARIAN_API_KEY="your-api-key"
```

### Custom Base URL

For self-hosted instances:

```python
client = Cnidarian(
    api_key="your-key",
    base_url="https://your-instance.example.com/api"
)
```

### Default Agent

Set a default agent to avoid passing `agent_id` every time:

```python
client = Cnidarian(
    api_key="your-key",
    agent_id="default-agent-id"
)

# Now you can chat without specifying agent_id
response = await client.chat("Hello!")
```

## Error Handling

```python
from cnidarian import (
    Cnidarian,
    CnidarianError,
    AuthenticationError,
    RateLimitError,
    NotFoundError
)

try:
    async with Cnidarian(api_key="key") as client:
        response = await client.chat("Hello", agent_id="agent-1")
except AuthenticationError:
    print("Invalid API key")
except RateLimitError as e:
    print(f"Rate limited. Retry after {e.retry_after} seconds")
except NotFoundError:
    print("Agent not found")
except CnidarianError as e:
    print(f"API error: {e.message}")
```

## Type Hints

This package is fully typed. Use with mypy or your IDE for full type checking:

```python
from cnidarian import Cnidarian, ChatResponse, Agent

async def get_response(client: Cnidarian, msg: str) -> ChatResponse:
    return await client.chat(msg, agent_id="agent-1")
```

## Documentation

Full documentation at [docs.cnidarian.org](https://docs.cnidarian.org)

## License

MIT
