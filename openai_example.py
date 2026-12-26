"""List available Grid904 feeds and check source status without invoking a model."""
import asyncio
from agents import set_tracing_disabled
from agents.mcp import MCPServerStreamableHttp, create_static_tool_filter

URL = "https://api.grid904.com/mcp"
FREE = ["list_change_feeds", "get_feed_status", "check_feed_updates"]


async def main():
    set_tracing_disabled(True)
    async with MCPServerStreamableHttp(
        name="Grid904 feeds",
        params={"url": URL},
        tool_filter=create_static_tool_filter(allowed_tool_names=FREE),
        client_session_timeout_seconds=20,
        cache_tools_list=True,
    ) as server:
        # Only the free tools above are exposed when passing this server to an Agent.
        status = await server.call_tool("get_feed_status", {})
        if status.isError or not status.structuredContent:
            raise RuntimeError("Feed status unavailable")
        for feed in status.structuredContent["feeds"]:
            print(feed["slug"], feed["available"], feed["checked"], feed["records"])


if __name__ == "__main__":
    asyncio.run(main())
