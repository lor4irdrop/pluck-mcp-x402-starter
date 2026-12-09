#!/usr/bin/env node
/**
 * Pluck live probe — zero-dependency Node.js (>= 20) agent script.
 *
 * What it does, live against https://plucklive.com:
 *   1. Downloads Pluck's free discovery documents
 *      (/.well-known/x402.json, /openapi.json, /.well-known/agent-card.json,
 *       /.well-known/mcp.json, /llms.txt) and saves them verbatim.
 *   2. Calls three /api/x402/* endpoints WITHOUT paying, and saves the
 *      HTTP 402 x402 v2 payment-challenge JSON each one returns. No payment
 *      is made and no wallet is needed for this step — the 402 body is the
 *      machine-readable price/accepts descriptor for the endpoint.
 *   3. Probes the MCP server (POST /api/mcp initialize) with a hard 15 s
 *      timeout and records the honest outcome (success or timeout).
 *
 * Paid calls (NOT run by this script — they need a wallet or a key):
 *   - Base USDC via x402 v2:  npx @agentcash/cli fetch "<x402 url>"
 *   - Tempo OUSD / USDC.e via MPP:  npx mppx "<x402 url>"
 *   - Or pass a $5 one-time Pluck Pro key:  curl -H "x-pluck-key: <key>" "<x402 url>"
 *
 * Usage:
 *   node scripts/pluck-agent.mjs [--out examples/live-output]
 *
 * Output: one line per live call, e.g.
 *   [200] GET https://plucklive.com/.well-known/x402.json (7654 bytes)
 *   [402] GET https://plucklive.com/api/x402/url-markdown?url=https://plucklive.com
 *         -> Payment Required via x402 v2 (Base USDC) or pass x-pluck-key header.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(ROOT, process.argv[2] === "--out" && process.argv[3] ? process.argv[3] : "examples/live-output");
await mkdir(outDir, { recursive: true });

const DISCOVERY = [
  [".well-known/x402.json", "well-known-x402.json"],
  [".well-known/mcp.json", "well-known-mcp.json"],
  [".well-known/agent-card.json", "well-known-agent-card.json"],
  [".well-known/mcp/server-card.json", "well-known-mcp-server-card.json"],
  ["openapi.json", "openapi.json"],
  ["llms.txt", "llms.txt"],
];

// x402 demo calls — deliberately UNPAID, so the server answers 402 with the
// payment challenge. Nothing here spends money.
const X402_DEMO = [
  ["https://plucklive.com/api/x402/url-markdown?url=https://plucklive.com", "x402-402-url-markdown.json"],
  ["https://plucklive.com/api/x402/domain-intel?domain=plucklive.com", "x402-402-domain-intel.json"],
  ["https://plucklive.com/api/x402/score-hook?hook=Stop%20buying%20bitter%20matcha", "x402-402-score-hook.json"],
];

const MCP_URL = "https://plucklive.com/api/mcp";

async function fetchText(url, { method = "GET", headers = {}, body = undefined, timeoutMs = 20000 } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { method, headers, body, signal: ctrl.signal });
    return { status: res.status, text: await res.text() };
  } finally {
    clearTimeout(t);
  }
}

let ok = 0;
for (const [path, file] of DISCOVERY) {
  const url = `https://plucklive.com/${path}`;
  try {
    const { status, text } = await fetchText(url);
    await writeFile(join(outDir, file), text);
    console.log(`[${status}] GET ${url} (${text.length} bytes)`);
    if (status === 200) ok++;
  } catch (e) {
    console.log(`[ERR] GET ${url} -> ${e.name}: ${e.message}`);
  }
}

for (const [url, file] of X402_DEMO) {
  try {
    const { status, text } = await fetchText(url);
    await writeFile(join(outDir, file), text);
    let detail = "";
    try {
      const j = JSON.parse(text);
      if (j.error) detail = ` -> ${j.error}`;
    } catch { /* keep raw */ }
    console.log(`[${status}] GET ${url}${detail}`);
    if (status === 402) ok++;
  } catch (e) {
    console.log(`[ERR] GET ${url} -> ${e.name}: ${e.message}`);
  }
}

// MCP probe: streamable-HTTP initialize, hard 15 s cap. The SSE stream may stay
// open, so we only read the first chunk, then cancel — we record the outcome,
// we do not hang.
try {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(MCP_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
      body: JSON.stringify({
        jsonrpc: "2.0", id: 1, method: "initialize",
        params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "pluck-starter-probe", version: "0.1.0" } },
      }),
      signal: ctrl.signal,
    });
    const reader = res.body.getReader();
    const { value } = await Promise.race([
      reader.read(),
      new Promise((r) => setTimeout(() => r({ value: null, timeout: true }), 10000)),
    ]);
    try { await reader.cancel(); } catch {}
    const snippet = value ? new TextDecoder().decode(value).slice(0, 400) : "(empty first chunk)";
    const note = { probedAt: new Date().toISOString(), url: MCP_URL, httpStatus: res.status, firstChunk: snippet };
    await writeFile(join(outDir, "mcp-probe-note.json"), JSON.stringify(note, null, 2) + "\n");
    console.log(`[${res.status}] POST ${MCP_URL} initialize -> first chunk: ${snippet.slice(0, 120)}`);
    ok++;
  } finally {
    clearTimeout(t);
  }
} catch (e) {
  const note = { probedAt: new Date().toISOString(), url: MCP_URL, outcome: "timeout", error: `${e.name}: ${e.message}` };
  await writeFile(join(outDir, "mcp-probe-note.json"), JSON.stringify(note, null, 2) + "\n");
  console.log(`[timeout] POST ${MCP_URL} initialize -> no response within 15s (${e.name})`);
}

console.log(`\nDone. ${ok}/${DISCOVERY.length + X402_DEMO.length + 1} live calls captured to ${outDir}/`);
process.exit(0);
