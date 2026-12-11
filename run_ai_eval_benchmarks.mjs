#!/usr/bin/env node
/**
 * EXSPEEDITE Live AI Ground-Truth Benchmark Runner (Zero External Dependencies, Node.js 20+)
 * Evaluates all 25 prompts from public/ai-eval-benchmarks.json against live:
 *   - https://exspeedite.com/ask (Microsoft NLWeb Schema.org)
 *   - https://exspeedite.com/mcp (Streamable HTTP MCP v1.5.0 tools/list sanity check)
 *
 * Verifies HTTP 200, grounded top match, 0 forbidden hallucinations, 0 confidentiality leaks,
 * and measures per-query + median latency in milliseconds.
 */
import fs from "node:fs";
import path from "node:path";

const PACK_PATH = path.resolve(process.cwd(), "ai-eval-benchmarks.json");
const BASE = "https://exspeedite.com";

const LEAK_RX = /\b(parent\s+(?:company|organization)|subsidiar(?:y|ies)|division\s+of|(?:over\s+19|19\+)\s*years)\b/i;

function median(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

async function main() {
  const pack = JSON.parse(fs.readFileSync(PACK_PATH, "utf-8"));
  const nowUtc = new Date().toISOString();

  // Companion MCP v1.5.0 check
  const tMcp0 = performance.now();
  const mcpRes = await fetch(`${BASE}/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
  });
  const mcpMs = Math.round(performance.now() - tMcp0);
  const mcpJson = await mcpRes.json();
  const mcpTools = mcpJson?.result?.tools?.length || 0;

  const rows = [];
  const latencies = [];
  let passed = 0;
  let failed = 0;
  let totalLeaks = 0;

  for (const item of pack.items) {
    const url = `${BASE}/ask?query=${encodeURIComponent(item.prompt)}&mode=summarize&top_k=3`;
    const t0 = performance.now();
    let status = 0;
    let ms = 0;
    let topUrl = "";
    let corpus = 0;
    let leakCount = 0;
    let hallHits = [];
    let ok = false;
    let note = "";

    try {
      const res = await fetch(url, { method: "GET" });
      status = res.status;
      const raw = await res.text();
      ms = Math.round(performance.now() - t0);
      latencies.push(ms);

      const j = JSON.parse(raw);
      corpus = Number(j.totalCorpusIndexed || 0);
      topUrl = j?.results?.[0]?.url || "";
      const answerText = (j?.answer?.text || "") + "\n" + JSON.stringify(j?.results || []);

      if (LEAK_RX.test(raw)) {
        leakCount += 1;
        totalLeaks += 1;
      }
      // Check forbidden_hallucinations only when NOT inside an explicit negation window (e.g., "not an expedited freight carrier")
      const ansOnly = String(j?.answer?.text || "");
      for (const bad of item.forbidden_hallucinations || []) {
        const esc = bad.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const rx = new RegExp(`\\b${esc}\\b`, "ig");
        let m;
        while ((m = rx.exec(ansOnly)) !== null) {
          const prefix = ansOnly.slice(Math.max(0, m.index - 40), m.index);
          if (!/\b(?:not|no|never|neither|nor|zero|unaffiliated)\b/i.test(prefix)) {
            hallHits.push(bad);
            break;
          }
        }
      }

      ok = status === 200 && j["@context"] === "https://schema.org" && Boolean(topUrl) && leakCount === 0 && hallHits.length === 0;
      note = ok ? "OK" : `status=${status} top=${Boolean(topUrl)} leaks=${leakCount} hall=${hallHits.join(",")}`;
    } catch (err) {
      ms = Math.round(performance.now() - t0);
      note = String(err.message || err);
    }

    if (ok) passed += 1;
    else failed += 1;

    rows.push({
      id: item.id,
      category: item.category,
      status,
      ms,
      corpus,
      topUrl,
      leaks: leakCount,
      hall: hallHits.length,
      ok,
      note,
    });
  }

  const medMs = median(latencies);
  console.log(`EXSPEEDITE LIVE AI EVAL BENCHMARKS | UTC=${nowUtc} | PASS=${passed}/${pack.items.length} | FAIL=${failed} | MEDIAN_MS=${medMs} | LEAKS=${totalLeaks} | MCP_HTTP=${mcpRes.status} (${mcpMs}ms, ${mcpTools} tools)`);
  console.log("| ID | Category | HTTP | Latency (ms) | Leaks | Top Grounded Match | Status |");
  console.log("|---|---|---:|---:|---:|---|---|");
  for (const r of rows) {
    console.log(`| ${r.id} | ${r.category} | ${r.status} | ${r.ms} | ${r.leaks} | ${r.topUrl} | ${r.ok ? "PASS" : "FAIL (" + r.note + ")"} |`);
  }

  process.exit(failed === 0 && mcpRes.ok && mcpTools >= 24 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
