# Grid904 MCP

[Connect](https://api.grid904.com/connect) · [Tool directory](https://api.grid904.com/integrations/profile.json) · [Data catalog](https://api.grid904.com/catalog) · [Research boards](https://api.grid904.com/boards)

Use Grid904 in GitHub Copilot or another MCP client to look up SEC filings, compare GPU offers, inspect electricity data and trace observations to their sources. The hosted server provides read-only research and discovery tools over Streamable HTTP.

**Endpoint** `https://api.grid904.com/mcp`  
**Registry name** `com.grid904.api/grid904`  
**Access** Discovery and the filing example below are free. No API key, account or wallet is required. Paid datasets require a separate HTTP request and x402 payment.

## Connect GitHub Copilot in VS Code

1. Open the Command Palette and run **MCP: Add Server**.
2. Choose **HTTP** and enter `https://api.grid904.com/mcp`.
3. Name the server `grid904`, select a scope and review the trust prompt.
4. Open Copilot Chat in agent mode and enable Grid904 in the tools picker.

For workspace configuration, merge this entry into `.vscode/mcp.json` and keep your existing servers.

```json
{
  "servers": {
    "grid904": {
      "type": "http",
      "url": "https://api.grid904.com/mcp"
    }
  }
}
```

Other MCP clients can use the same URL with Streamable HTTP. [VS Code configuration reference](https://code.visualstudio.com/docs/agents/reference/mcp-configuration)

## Try a research question

> Show Apple's five most recent 10-Ks in the Grid904 index. Include the filing dates, accession numbers, SEC links and the date through which the index is current.

The request below calls `list_filing_documents` with Apple's CIK and a form filter. Check `source_as_of` before describing the results as current.

```sh
curl -sS https://api.grid904.com/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  --data '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"list_filing_documents","arguments":{"company_id":"cik:0000320193","form":"10-K","order":"filing_date_desc","limit":5}}}'
```

## Explore other datasets

| Research question | Start with | Check before comparing |
| --- | --- | --- |
| Which inference endpoints cover Rubin and GB300? | `list_routes`, then `get_route` with `{"id":"signal.hwagent"}` | Benchmark workload, serving speed and cost assumptions |
| How do GPU offers compare? | `list_compute_datasets` and `get_compute_schema` | Per-GPU versus per-rack prices and observation dates |
| What electricity data covers a site? | `list_atlas_datasets` and `get_atlas_schema` | Geography, source and snapshot date |
| How did a bank perform relative to peers? | `review_bank_quarter` | Peer group and reporting period |

To inspect a paid route, request its catalog example URL without payment headers. A valid payment challenge returns HTTP 402. Review the resource, network, asset, recipient and amount before approving a purchase in a separate payment client. Keep wallet credentials out of chat and configuration files.

## Developer resources

- [Hosted server manifest](https://api.grid904.com/.well-known/mcp/server.json) and [official MCP Registry entry](https://registry.modelcontextprotocol.io/v0.1/servers/com.grid904.api%2Fgrid904/versions/latest)
- [OpenAPI](https://api.grid904.com/openapi.json), [x402 resources](https://api.grid904.com/.well-known/x402) and [integrations](https://api.grid904.com/integrations)
- [Coverage and methodology](https://api.grid904.com/quality)
