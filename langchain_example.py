"""Use a free Grid904 tool with LangChain. No LLM or payment client required."""
import asyncio
from langchain_mcp_adapters.client import MultiServerMCPClient


async def main():
    client = MultiServerMCPClient({
        "grid904": {"transport": "http", "url": "https://api.grid904.com/mcp"}
    })
    free = {"check_feed_updates", "get_feed_status", "estimate_agent_cost"}
    tools = {tool.name: tool for tool in await client.get_tools() if tool.name in free}
    if "check_feed_updates" not in tools:
        raise RuntimeError("Free feed check unavailable")
    result = await tools["check_feed_updates"].ainvoke({
        "feed": "model-pricing", "watch": "openai,anthropic"
    })
    print(result)


if __name__ == "__main__":
    asyncio.run(main())
