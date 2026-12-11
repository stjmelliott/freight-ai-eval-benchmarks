#!/usr/bin/env node
/**
 * EXSPEEDITE Live Postman v2.1 Collection Runner (Zero External Dependencies, Node.js 20+)
 * Parses exspeedite-agentic-web.postman_collection.json and replays all 21 live
 * GET/POST requests against https://exspeedite.com, verifying HTTP 200, protocol payloads,
 * roundtrip latency (ms), and zero confidentiality leaks.
 */
import fs from "node:fs";
import path from "node:path";

const COL_PATH = path.resolve(process.cwd(), "exspeedite-agentic-web.postman_collection.json");
const LEAK_RX = /\b(parent\s+(?:company|organization)|subsidiar(?:y|ies)|division\s+of|(?:over\s+19|19\+)\s*years)\b/i;

function median(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

async function main() {
  const col = JSON.parse(fs.readFileSync(COL_PATH, "utf-8"));
  const baseUrl = (col.variable || []).find((v) => v.key === "baseUrl")?.value || "https://exspeedite.com";
  const nowUtc = new Date().toISOString();

  const rows = [];
  const latencies = [];
  let passed = 0;
  let failed = 0;
  let totalLeaks = 0;

  for (const folder of col.item || []) {
    for (const entry of folder.item || []) {
      const req = entry.request;
      const method = (req.method || "GET").toUpperCase();
      const rawUrl = typeof req.url === "string" ? req.url : req.url?.raw || "";
      const url = rawUrl.replace(/\{\{baseUrl\}\}/g, baseUrl);
      const headers = { "User-Agent": "EXSPEEDITE-Postman-Verifier/2.1" };
      for (const h of req.header || []) {
        if (h.key && h.value) headers[h.key] = h.value;
      }
      const body = req.body?.mode === "raw" ? req.body.raw : undefined;

      const t0 = performance.now();
      let status = 0;
      let ms = 0;
      let bytes = 0;
      let leaks = 0;
      let ok = false;
      let detail = "";

      try {
        const res = await fetch(url, { method, headers, body });
        status = res.status;
        const text = await res.text();
        ms = Math.round(performance.now() - t0);
        bytes = Buffer.byteLength(text, "utf-8");
        latencies.push(ms);

        // Strip negative-assertion test lists ("forbidden_hallucinations") when scanning ai-eval-benchmarks.json for leaks
        const scanText = url.endsWith("/ai-eval-benchmarks.json")
          ? text.replace(/"forbidden_hallucinations"\s*:\s*\[[^\]]*\]/g, '"forbidden_hallucinations":[]')
          : text;
        if (LEAK_RX.test(scanText)) {
          leaks = 1;
          totalLeaks += 1;
        }

        let protoOk = true;
        if (status === 200 && url.endsWith("/mcp")) {
          const j = JSON.parse(text);
          if (j.error || j.result?.isError) {
            protoOk = false;
            detail = "MCP error";
          } else {
            detail = j.result?.tools ? `${j.result.tools.length} tools` : `tool=${j.result?.structuredContent?.tool || "ok"}`;
          }
        } else if (status === 200 && url.endsWith("/a2a")) {
          const j = JSON.parse(text);
          const st = j.result?.task?.status?.state;
          protoOk = st === "TASK_STATE_COMPLETED";
          detail = `state=${st} tool=${j.result?.task?.metadata?.toolExecuted || ""}`;
        } else if (status === 200 && headers.Accept === "text/markdown") {
          const ct = res.headers.get("content-type") || "";
          protoOk = ct.toLowerCase().includes("text/markdown");
          detail = `ct=${ct.split(";")[0]} tok=${res.headers.get("x-markdown-tokens") || "n/a"}`;
        } else if (status === 200) {
          detail = "OK";
        } else {
          detail = `HTTP ${status}`;
        }

        ok = status === 200 && protoOk && leaks === 0;
      } catch (err) {
        ms = Math.round(performance.now() - t0);
        detail = String(err.message || err);
      }

      if (ok) passed += 1;
      else failed += 1;

      rows.push({
        folder: folder.name,
        name: entry.name,
        method,
        status,
        ms,
        bytes,
        leaks,
        ok,
        detail,
      });
    }
  }

  const medMs = median(latencies);
  console.log(`EXSPEEDITE POSTMAN v2.1 LIVE RUN | UTC=${nowUtc} | PASS=${passed}/${rows.length} | FAIL=${failed} | MEDIAN_MS=${medMs} | LEAKS=${totalLeaks}`);
  console.log("| # | Folder | Request | Method | HTTP | Latency (ms) | Bytes | Leaks | Detail | Status |");
  console.log("|---:|---|---|---|---:|---:|---:|---:|---|---|");
  rows.forEach((r, idx) => {
    console.log(`| ${idx + 1} | ${r.folder} | ${r.name} | ${r.method} | ${r.status} | ${r.ms} | ${r.bytes.toLocaleString()} | ${r.leaks} | ${r.detail} | ${r.ok ? "PASS" : "FAIL"} |`);
  });

  process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
