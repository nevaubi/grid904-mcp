# Grid904 MCP

[Connect](https://api.grid904.com/connect) · [Tool directory](https://api.grid904.com/integrations/profile.json) · [Data catalog](https://api.grid904.com/catalog) · [Research boards](https://api.grid904.com/boards)

Use Grid904 in GitHub Copilot or another MCP client to look up SEC filings, compare GPU offers, inspect electricity data and trace observations to their sources. The hosted server supports free discovery, paid analysis and scheduled data feeds over Streamable HTTP.

**Endpoint** `https://api.grid904.com/mcp`  
**Registry name** `com.grid904.api/grid904`  
**Access** Discovery and the filing example below are free. No API key, account or wallet is required. For a paid service or feed, call its MCP tool without a payment to receive an unsigned quote. An authorized client can pay the quoted amount in USDC over MCP or HTTP.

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

## Client examples

Each example connects directly to Grid904. None calls a model, signs a transaction or requires a wallet. Run the scripts from a checkout of this repository. Use a clean virtual environment for the Python dependencies.

| Client | What to run | What it checks |
| --- | --- | --- |
| Python 3.12 | `python watch.py` | Free model pricing check and unsigned quote when changes match |
| Node.js 24.2+ | `node watch.mjs` | Free crypto market check and unsigned quote when changes match |
| JavaScript MCP SDK | `node sdk.mjs` | Estimate the price of one inference analysis and two feed pages |
| OpenAI Agents SDK | `python openai_example.py` | Check when each feed was last observed and whether it can serve data |
| LangChain MCP adapters | `python langchain_example.py` | Check for matching model changes using a free tool |

The first two examples use only the standard library. Install the following dependencies for the last three examples.

```sh
npm install @modelcontextprotocol/sdk@1.32.3
python -m pip install openai-agents==0.30.0 langchain-mcp-adapters==0.3.2 mcp==1.30.0
```

Use [mcp.json](mcp.json) for clients that accept an `mcpServers` configuration with remote HTTP. VS Code uses the `servers` format shown above. Check the tool names before enabling a paid client. The examples only call the free tools or ask for a quote.

## Paid services and feeds

1. Explore `list_agent_services` or `list_change_feeds`. Inspect the live [directory](https://api.grid904.com/agent-services.json) for parameters and current prices.
2. Call `get_feed_status` for availability, then `check_feed_updates` with a feed slug and optional `watch` terms. Use `estimate_agent_cost` with `{"calls":{"service_inference_cost":1,"feed_model_pricing":2}}` to budget one analysis and two pages.
3. Request a quote with the desired arguments. Review the resource, amount, scheme, network, asset and payee. Only a payment-enabled client with buyer authorization should supply an x402 v2 object as `params._meta["x402/payment"]`. Keep the arguments identical and private keys outside the client conversation. For 4Mica, a guarantee precedes clearing. Reconcile any unclear outcome before considering another request.
4. Persist each retrieved page and its `next_cursor` together. Use the same watch terms on subsequent pages. After the final page, wait for the next source check. A free check reporting zero matches can advance its cursor without payment. No background payment is authorized by enabling a feed.

## Product guide

The links below return unsigned HTTP quotes. Each successful service call or feed page is priced separately. The feed schedule describes observation frequency. A source may publish less frequently. Net changes compare observed versions, with a rolling history of up to 31 days from launch. A record leaving a rolling window need not mean the source withdrew it.

| MCP tool | Example | USDC | Check interval |
| --- | --- | ---: | --- |
| `service_inference_cost` | [AI inference cost optimizer](https://api.grid904.com/v1/services/inference-cost?input_tokens=40000000&output_tokens=8000000&context=128000&tools=true&structured=true) | 0.10 | On request |
| `service_model_fallback` | [AI model fallback planner](https://api.grid904.com/v1/services/model-fallback?input_tokens=40000000&output_tokens=8000000&model=Amazon-FMR%2FErgo) | 0.05 | On request |
| `service_gpu_procurement` | [GPU procurement intelligence](https://api.grid904.com/v1/services/gpu-procurement?sku=Standard_NC8as_T4_v3&hours=500&instances=4) | 0.15 | On request |
| `service_sec_filing_intelligence` | [SEC filing intelligence](https://api.grid904.com/v1/services/sec-filing-intelligence?company=NVDA&since=2026-01-01) | 0.15 | On request |
| `service_company_diligence` | [Company due diligence](https://api.grid904.com/v1/services/company-diligence?company=NVDA) | 0.50 | On request |
| `service_counterparty_risk` | [Counterparty risk assessment](https://api.grid904.com/v1/services/counterparty-risk?name=AEROCARIBBEAN+AIRLINES) | 0.25 | On request |
| `service_congressional_activity` | [Congressional Activity Monitor](https://api.grid904.com/v1/services/congressional-activity?chamber=all) | 0.10 | On request |
| `service_prediction_markets` | [Prediction Market Intelligence](https://api.grid904.com/v1/services/prediction-markets?venue=kalshi) | 0.10 | On request |
| `service_macro_events` | [Macroeconomic Event Monitor](https://api.grid904.com/v1/services/macro-events?panel=all) | 0.05 | On request |
| `service_supply_chain_exposure` | [Supply Chain Exposure](https://api.grid904.com/v1/services/supply-chain-exposure?company=NVDA) | 0.25 | On request |
| `service_cybersecurity_exposure` | [Cybersecurity Exposure Monitor](https://api.grid904.com/v1/services/cybersecurity-exposure?vendor=Microsoft&product=Windows) | 0.10 | On request |
| `service_industry_brief` | [Industry Research Brief](https://api.grid904.com/v1/services/industry-brief?industry=semiconductors) | 1.00 | On request |
| `feed_model_pricing` | [AI model pricing and availability](https://api.grid904.com/v1/feeds/model-pricing) | 0.02 | Hourly |
| `feed_gpu_pricing` | [GPU cloud price changes](https://api.grid904.com/v1/feeds/gpu-pricing) | 0.05 | 6 hours |
| `feed_sec_watchlist` | [SEC company filings watchlist](https://api.grid904.com/v1/feeds/sec-watchlist) | 0.10 | Daily |
| `feed_prediction_markets` | [Prediction market changes](https://api.grid904.com/v1/feeds/prediction-markets) | 0.03 | 15 minutes |
| `feed_federal_regulations` | [Federal Register changes](https://api.grid904.com/v1/feeds/federal-regulations) | 0.05 | Daily |
| `feed_sanctions_enforcement` | [Sanctions and enforcement changes](https://api.grid904.com/v1/feeds/sanctions-enforcement) | 0.10 | Daily |
| `feed_semiconductors` | [Semiconductor industry monitor](https://api.grid904.com/v1/feeds/semiconductors) | 0.15 | Daily |
| `feed_government_contracts` | [Federal contract activity](https://api.grid904.com/v1/feeds/government-contracts) | 0.10 | Daily |
| `feed_crypto_markets` | [Crypto market conditions](https://api.grid904.com/v1/feeds/crypto-markets) | 0.02 | 15 minutes |
| `feed_macro_releases` | [Macroeconomic releases and revisions](https://api.grid904.com/v1/feeds/macro-releases) | 0.10 | Daily |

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
