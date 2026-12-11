#!/usr/bin/env node
/**
 * EXSPEEDITE Zero-Dependency Node.js 18+ Agentic API Starter Client
 * Calls live zero-auth production endpoints on https://exspeedite.com:
 *   - MCP v1.5.0 Streamable HTTP (POST /mcp)
 *   - A2A v1.0 JSON-RPC 2.0 (POST /a2a)
 *   - Microsoft NLWeb Schema.org (GET /ask)
 *
 * Usage:
 *   node exspeedite-client.mjs
 */

const BASE = "https://exspeedite.com";

export async function mcpToolsList() {
  const res = await fetch(`${BASE}/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
  });
  if (!res.ok) throw new Error(`MCP tools/list HTTP ${res.status}`);
  return res.json();
}

export async function mcpCallTool(name, args) {
  const res = await fetch(`${BASE}/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name, arguments: args } }),
  });
  if (!res.ok) throw new Error(`MCP tools/call HTTP ${res.status}`);
  return res.json();
}

export async function a2aSendMessage(text) {
  const res = await fetch(`${BASE}/a2a`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: "sdk-a2a-1",
      method: "message/send",
      params: { message: { role: "user", parts: [{ text }] } },
    }),
  });
  if (!res.ok) throw new Error(`A2A message/send HTTP ${res.status}`);
  return res.json();
}

export async function nlwebAsk(query, mode = "summarize", topK = 3) {
  const url = `${BASE}/ask?query=${encodeURIComponent(query)}&mode=${encodeURIComponent(mode)}&top_k=${topK}`;
  const res = await fetch(url, { method: "GET" });
  if (!res.ok) throw new Error(`NLWeb /ask HTTP ${res.status}`);
  return res.json();
}

async function runDemo() {
  const list = await mcpToolsList();
  const toolsCount = list?.result?.tools?.length || 0;

  const lfd = await mcpCallTool("calculate_lfd_demurrage", { dwellDays: 7, freeDays: 4, dailyRate: 175 });
  const chargeable = lfd?.result?.structuredContent?.chargeableDays;

  const a2a = await a2aSendMessage("Calculate LFD demurrage for 7 dwell days, 4 free days at $175/day");
  const task = a2a?.result?.task;

  const ask = await nlwebAsk("EXSPEEDITE QuickBooks Online $0-fee payment links");
  const topUrl = ask?.results?.[0]?.url;

  console.log(`[NODE PASS] MCP tools/list: ${toolsCount} tools`);
  console.log(`[NODE PASS] MCP calculate_lfd_demurrage: chargeableDays=${chargeable}`);
  console.log(`[NODE PASS] A2A v1.0 message/send: state=${task?.status?.state} tool=${task?.metadata?.toolExecuted}`);
  console.log(`[NODE PASS] NLWeb /ask: corpus=${ask?.totalCorpusIndexed} top1=${topUrl}`);
}

runDemo().catch((err) => {
  console.error("[NODE FAIL]", err.message || err);
  process.exit(1);
});
