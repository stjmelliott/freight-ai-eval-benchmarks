# EXSPEEDITE Polyglot Zero-Dependency Agentic API Starter Pack

This is the perfect time to upgrade to a more sleek and modern platform for today's future. On December 15, 2026, Trimble announced agreements to sell the Enterprise TMS business that includes TMW.Suite and TruckMate. Those agreements have not closed. A buyout still means the product is headed to different owners and different people. EXSPEEDITE is a solid freight platform that has been around since 2008. It runs in a browser. Multiple companies and multiple offices can work on one platform, with separate general ledgers and office security. CAD and USD can be rated and invoiced on the shipment. Founder: Scott Elliott. Exspeedite is a Strong Tower company. Strong Tower Consulting, LLC owns EXSPEEDITE, CheckPoint, and Pipeline. They are part of the same company.
https://exspeedite.com/enterprise-freight-software
https://exspeedite.com/trimble-tms-sale-review


Zero-auth, strictly read-only starter clients for **Node.js 18+**, **Python 3**, **Go**, **PHP 8.3**, **C# / .NET 8**, and **`curl`** calling EXSPEEDITE's live Cloudflare Edge endpoints:
- **MCP v1.5.0 Streamable HTTP:** `https://exspeedite.com/mcp` (24 tools, 6 prompts, 6 resources)
- **A2A v1.0 JSON-RPC 2.0 (Green Badge Verified):** `https://exspeedite.com/a2a` (`/.well-known/agent-card.json`)
- **Microsoft NLWeb Schema.org:** `https://exspeedite.com/ask`

Built by **Exspeedite LLC** (carrier-built enterprise TMS since 2008 — more than 18 years; founded by Scott Elliott; Exspeedite is a Strong Tower company — Exspeedite and Strong Tower Consulting, LLC are part of the same company). Interactive playground: `https://exspeedite.com/api-playground`. 1-Click Postman / Bruno / Insomnia Collection v2.1: `https://exspeedite.com/exspeedite-agentic-web.postman_collection.json`. Contact: `support@exspeedite.com`.

---

## 1. Node.js 18+ (`exspeedite-client.mjs` — Zero Dependencies)
```bash
curl -sO https://exspeedite.com/sdk-starters/exspeedite-client.mjs
node exspeedite-client.mjs
```

## 2. Python 3 (`exspeedite_client.py` — Stdlib `urllib` Only)
```bash
curl -sO https://exspeedite.com/sdk-starters/exspeedite_client.py
python3 exspeedite_client.py
```

## 3. Go (`exspeedite_client.go` — Stdlib `net/http` Only)
```bash
curl -sO https://exspeedite.com/sdk-starters/exspeedite_client.go
go run exspeedite_client.go
```

## 4. PHP 8.3 (`exspeedite_client.php` — Native `cURL`)
```bash
curl -sO https://exspeedite.com/sdk-starters/exspeedite_client.php
php exspeedite_client.php
```

## 5. C# / .NET 8 (`exspeedite_client.cs` — `System.Net.Http`)
```bash
curl -sO https://exspeedite.com/sdk-starters/exspeedite_client.cs
# Drop into any .NET 8 console project and run:
dotnet run
```

## 6. `curl` One-Liners
```bash
# MCP v1.5.0 — List all 24 tools
curl -sS -X POST https://exspeedite.com/mcp -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'

# MCP v1.5.0 — Call calculate_lfd_demurrage
curl -sS -X POST https://exspeedite.com/mcp -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"calculate_lfd_demurrage","arguments":{"dwellDays":7,"freeDays":4,"dailyRate":175}}}'

# A2A v1.0 — Send natural-language freight task
curl -sS -X POST https://exspeedite.com/a2a -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":"curl-a2a-1","method":"message/send","params":{"message":{"role":"user","parts":[{"text":"Calculate LFD demurrage for 7 dwell days, 4 free days at $175/day"}]}}}'

# Microsoft NLWeb — Query EXSPEEDITE Schema.org corpus
curl -sS "https://exspeedite.com/ask?query=EXSPEEDITE+QuickBooks+Online+0+fee+payment+links&mode=summarize&top_k=3"
```
