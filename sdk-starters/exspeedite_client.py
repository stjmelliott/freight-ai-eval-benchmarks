#!/usr/bin/env python3
"""
EXSPEEDITE Zero-Dependency Python 3 Agentic API Starter Client (stdlib urllib)
Calls live zero-auth production endpoints on https://exspeedite.com:
  - MCP v1.5.0 Streamable HTTP (POST /mcp)
  - A2A v1.0 JSON-RPC 2.0 (POST /a2a)
  - Microsoft NLWeb Schema.org (GET /ask)

Usage:
  python exspeedite_client.py
"""
from __future__ import annotations

import json
import sys
import urllib.parse
import urllib.request

BASE = "https://exspeedite.com"
UA = "EXSPEEDITE-Python-Starter/1.0 (+https://exspeedite.com/api-playground)"


def _request_json(url: str, method: str = "GET", payload: dict | None = None) -> dict:
    headers = {"User-Agent": UA}
    data = None
    if payload is not None:
        data = json.dumps(payload).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=20) as resp:
        if resp.status != 200:
            raise RuntimeError(f"HTTP {resp.status} for {url}")
        return json.loads(resp.read().decode("utf-8"))


def mcp_tools_list() -> dict:
    return _request_json(f"{BASE}/mcp", "POST", {"jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {}})


def mcp_call_tool(name: str, arguments: dict) -> dict:
    return _request_json(
        f"{BASE}/mcp",
        "POST",
        {"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": name, "arguments": arguments}},
    )


def a2a_send_message(text: str) -> dict:
    return _request_json(
        f"{BASE}/a2a",
        "POST",
        {
            "jsonrpc": "2.0",
            "id": "py-a2a-1",
            "method": "message/send",
            "params": {"message": {"role": "user", "parts": [{"text": text}]}},
        },
    )


def nlweb_ask(query: str, mode: str = "summarize", top_k: int = 3) -> dict:
    qs = urllib.parse.urlencode({"query": query, "mode": mode, "top_k": top_k})
    return _request_json(f"{BASE}/ask?{qs}", "GET")


def main() -> int:
    tools = mcp_tools_list()["result"]["tools"]
    lfd = mcp_call_tool("calculate_lfd_demurrage", {"dwellDays": 7, "freeDays": 4, "dailyRate": 175})
    chargeable = lfd["result"]["structuredContent"]["chargeableDays"]

    a2a = a2a_send_message("Calculate LFD demurrage for 7 dwell days, 4 free days at $175/day")
    task = a2a["result"]["task"]

    ask = nlweb_ask("EXSPEEDITE QuickBooks Online $0-fee payment links")
    top_url = ask["results"][0]["url"]

    print(f"[PYTHON PASS] MCP tools/list: {len(tools)} tools")
    print(f"[PYTHON PASS] MCP calculate_lfd_demurrage: chargeableDays={chargeable}")
    print(f"[PYTHON PASS] A2A v1.0 message/send: state={task['status']['state']} tool={task['metadata']['toolExecuted']}")
    print(f"[PYTHON PASS] NLWeb /ask: corpus={ask['totalCorpusIndexed']} top1={top_url}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
