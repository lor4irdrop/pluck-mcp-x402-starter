# Live output — captured 2026-12-09

All files in this folder were captured live from <https://plucklive.com> on
2026-12-09 (~18:06 WIB / 11:06 UTC) by running:

```bash
node scripts/pluck-agent.mjs
```

No payment was made and no wallet or API key was used.

## Free discovery documents (HTTP 200)

| File | Source | Bytes |
| --- | --- | --- |
| `well-known-x402.json` | `GET /.well-known/x402.json` | 7654 |
| `well-known-mcp.json` | `GET /.well-known/mcp.json` | 5560 |
| `well-known-agent-card.json` | `GET /.well-known/agent-card.json` | 5637 |
| `well-known-mcp-server-card.json` | `GET /.well-known/mcp/server-card.json` | 584 |
| `openapi.json` | `GET /openapi.json` | 23957 |
| `llms.txt` | `GET /llms.txt` | 6078 |

## x402 payment challenges (HTTP 402 — unpaid calls)

These are the verbatim bodies the server returns when an `/api/x402/*`
endpoint is called without payment. Each one names the price, the Base USDC
asset (`0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`), the pay-to address,
and an example payload.

| File | Endpoint | Price |
| --- | --- | --- |
| `x402-402-url-markdown.json` | `GET /api/x402/url-markdown?url=https://plucklive.com` | $0.002 |
| `x402-402-domain-intel.json` | `GET /api/x402/domain-intel?domain=plucklive.com` | $0.002 |
| `x402-402-score-hook.json` | `GET /api/x402/score-hook?hook=Stop%20buying%20bitter%20matcha` | $0.01 |

## MCP probe

| File | Outcome |
| --- | --- |
| `mcp-probe-note.json` | `POST /api/mcp` initialize produced no response within 15 s (AbortError), two attempts on 2026-12-09. Recorded honestly; no fake MCP data included. |
