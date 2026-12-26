// npm install @modelcontextprotocol/sdk@1.32.3
// Discovery and cost estimation only. The amount is never authorized or sent.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const url = new URL("https://api.grid904.com/mcp");
const client = new Client({name: "grid904-budget-example", version: "1.0.0"});
try {
  await client.connect(new StreamableHTTPClientTransport(url));
  const {tools} = await client.listTools();
  const estimate = tools.find(tool => tool.name === "estimate_agent_cost");
  if (!estimate?.annotations?.readOnlyHint) throw Error("Budget tool unavailable");
  const calls = {service_inference_cost: 1, feed_model_pricing: 2};
  const result = await client.callTool({name: estimate.name, arguments: {calls}});
  if (result.isError || result.structuredContent?.charged !== false) throw Error("No estimate");
  console.log(result.structuredContent);
} finally {
  await client.close();
}
