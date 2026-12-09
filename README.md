# Pluck MCP + x402 Starter

A clean, working, MIT-licensed starter repo for building an AI agent on
[Pluck](https://plucklive.com) — the ecommerce / TikTok Shop agent platform.
Connect via the official MCP server, or call the pay-per-call x402 APIs
directly from a zero-dependency Node.js script.

> Built as an open-source example for a Pluck Taskmarket bounty.

## Links

- Pluck: <https://plucklive.com>
- Pluck for AI agents (endpoints, MCP, pricing): <https://plucklive.com/agents>
- MCP registry entry: `com.plucklive/pluck`

## Option A — MCP starter (Claude Code / Cursor)

One-line install (official snippet from <https://plucklive.com/agents>):

```bash
claude mcp add --transport http pluck https://plucklive.com/api/mcp
```

Or paste this into Claude Desktop / Cursor / Codex (`mcp.json` in this repo
has the same snippet):

```json
{
  "mcpServers": {
    "pluck": { "url": "https://plucklive.com/api/mcp" }
  }
}
```

## Option B — Node.js agent script (no MCP client needed)

Zero-dependency, Node.js >= 20. It fetches Pluck's free discovery documents
and calls three `/api/x402/*` endpoints **without paying**, capturing the
HTTP 402 x402 v2 payment-challenge JSON each one returns. No wallet, no key,
no money spent.

```bash
node scripts/pluck-agent.mjs
```

Live output (captured 2026-12-09, see `examples/live-output/`):

```text
[200] GET https://plucklive.com/.well-known/x402.json (7654 bytes)
[402] GET https://plucklive.com/api/x402/url-markdown?url=https://plucklive.com -> Payment Required via x402 v2 (Base USDC) or pass x-pluck-key header.
Done. 9/10 live calls captured to examples/live-output/
```

## The 16 pay-per-call endpoints

Source: <https://plucklive.com/agents> (2026-12-09). All are
`GET /api/x402/<name>?…` unless noted, priced in Base USDC via x402 v2
(`eip155:8453`), or OUSD/USDC.e on Tempo via MPP.

| Endpoint | Price | Returns |
| --- | --- | --- |
| `url-markdown?url=…` | $0.002 | Clean Markdown, title, headings, price, links & JSON-LD |
| `email-verify?email=…` | $0.002 | Live MX lookup, RFC syntax, disposable/role check |
| `domain-intel?domain=…` | $0.002 | DNS A/MX/NS, SPF/DMARC, DNS provider, HTTPS headers |
| `github-repo?repo=owner/name` | $0.003 | Stars, forks, license, topics, latest release, README excerpt |
| `reddit-thread?url=…` | $0.004 | Public Reddit post + top 15 comments as JSON |
| `store-tech-stack?url=…` | $0.003 | Shopify/Woo/Webflow detector, pixels, apps |
| `classify-intent` (POST) | $0.003 | Shopper intent: ready_to_buy, price_objection, shipping, doubt, spam |
| `seo-meta-audit?url=…` | $0.005 | Technical SEO + AI/GEO readiness score (0–100) |
| `shopify-extract?url=…` | $0.005 | Shopify extractor: price, currency, variants, stock, images |
| `tiktok-compliance?script=…` | $0.005 | TikTok Shop / UGC policy violation screener |
| `score-hook?hook=…` | $0.01 | 0–3 TikTok retention score & verdict |
| `tiktok-script?product=…` | $0.02 | 3 viral hooks + timed 30s shot-by-shot script |
| `objection-replies?product=…&objection=…` | $0.02 | 5 buyer objection replies (EN + FR) + camera cue |
| `score-hooks-batch` (POST) | $0.02 | Score & rank up to 10 hooks, returns the winner |
| `competitor-audit?url=…` | $0.03 | CRO score, trust signals, 5 checkout blockers, rewritten hooks |
| `product-pack?url=…` | $0.05 | Full shopping-host spec sheet, spoken intro, buyer cue chips |

Discovery (free, no payment): `/.well-known/x402.json`,
`/.well-known/mcp.json`, `/.well-known/agent-card.json`, `/openapi.json`,
`/llms.txt`.

## Paying for a call (when you are ready)

```bash
# Base USDC via x402 v2
npx @agentcash/cli fetch "https://plucklive.com/api/x402/domain-intel?domain=plucklive.com"

# Tempo OUSD / USDC.e via MPP
npx mppx "https://plucklive.com/api/x402/url-markdown?url=https%3A%2F%2Fplucklive.com%2Ffor%2Fskincare"

# Or skip wallets with a $5 one-time Pluck Pro key
curl -H "x-pluck-key: <issued-after-checkout>" "https://plucklive.com/api/x402/shopify-extract?url=https%3A%2F%2Fplucklive.com%2Ffor%2Fskincare"
```

## Honest notes (verified live 2026-12-09)

- **No `/api/v1/*` endpoints exist.** Unknown paths on plucklive.com return
  the site shell (HTTP 200 HTML), so this repo uses the documented
  `/api/x402/*` surface plus the free discovery documents instead.
- **The x402 samples are real 402 challenges, not paid results.** This repo
  spends $0: the three `x402-402-*.json` files in `examples/live-output/`
  are the verbatim payment-challenge bodies the server returns to an unpaid
  call (price, asset, pay-to address, and an example payload included).
- **MCP initialize did not answer from this sandbox.** `POST
  https://plucklive.com/api/mcp` produced no response within 15 s on two
  attempts on 2026-12-09 (recorded in
  `examples/live-output/mcp-probe-note.json`). The install snippet above is
  the official one from plucklive.com/agents — try it from your own Claude
  Code / Cursor install.

## Layout

```text
mcp.json                  MCP server config snippet (Claude Desktop / Cursor / Codex)
scripts/pluck-agent.mjs   Zero-dependency live probe (discovery + x402 402s + MCP probe)
examples/live-output/     Real JSON captured live from plucklive.com, 2026-12-09
```

## License

MIT — see [LICENSE](LICENSE).
