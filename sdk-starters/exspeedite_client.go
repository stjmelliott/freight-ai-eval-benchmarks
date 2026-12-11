// EXSPEEDITE Zero-Dependency Go Agentic API Starter Client (stdlib net/http)
// Calls live zero-auth production endpoints on https://exspeedite.com:
//   - MCP v1.5.0 Streamable HTTP (POST /mcp)
//   - A2A v1.0 JSON-RPC 2.0 (POST /a2a)
//   - Microsoft NLWeb Schema.org (GET /ask)
//
// Usage:
//   go run exspeedite_client.go
package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"time"
)

const baseURL = "https://exspeedite.com"

var client = &http.Client{Timeout: 20 * time.Second}

func postJSON(endpoint string, payload any) (map[string]any, error) {
	raw, err := json.Marshal(payload)
	if err != nil {
		return nil, err
	}
	req, err := http.NewRequest(http.MethodPost, baseURL+endpoint, bytes.NewReader(raw))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("User-Agent", "EXSPEEDITE-Go-Starter/1.0")
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("HTTP %d from %s", resp.StatusCode, endpoint)
	}
	var out map[string]any
	if err := json.Unmarshal(body, &out); err != nil {
		return nil, err
	}
	return out, nil
}

func getJSON(endpoint string) (map[string]any, error) {
	req, err := http.NewRequest(http.MethodGet, baseURL+endpoint, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", "EXSPEEDITE-Go-Starter/1.0")
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("HTTP %d from %s", resp.StatusCode, endpoint)
	}
	var out map[string]any
	if err := json.Unmarshal(body, &out); err != nil {
		return nil, err
	}
	return out, nil
}

func main() {
	// 1. MCP v1.5.0 tools/list
	listRes, err := postJSON("/mcp", map[string]any{
		"jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": map[string]any{},
	})
	if err != nil {
		fmt.Fprintln(os.Stderr, "[GO FAIL] MCP tools/list:", err)
		os.Exit(1)
	}
	tools := listRes["result"].(map[string]any)["tools"].([]any)
	fmt.Printf("[GO PASS] MCP tools/list: %d tools\n", len(tools))

	// 2. MCP v1.5.0 tools/call (calculate_lfd_demurrage)
	callRes, err := postJSON("/mcp", map[string]any{
		"jsonrpc": "2.0", "id": 2, "method": "tools/call",
		"params": map[string]any{
			"name":      "calculate_lfd_demurrage",
			"arguments": map[string]any{"dwellDays": 7, "freeDays": 4, "dailyRate": 175},
		},
	})
	if err != nil {
		fmt.Fprintln(os.Stderr, "[GO FAIL] MCP tools/call:", err)
		os.Exit(1)
	}
	sc := callRes["result"].(map[string]any)["structuredContent"].(map[string]any)
	fmt.Printf("[GO PASS] MCP calculate_lfd_demurrage: chargeableDays=%v\n", sc["chargeableDays"])

	// 3. A2A v1.0 message/send
	a2aRes, err := postJSON("/a2a", map[string]any{
		"jsonrpc": "2.0", "id": "go-a2a-1", "method": "message/send",
		"params": map[string]any{
			"message": map[string]any{
				"role":  "user",
				"parts": []map[string]any{{"text": "Calculate LFD demurrage for 7 dwell days, 4 free days at $175/day"}},
			},
		},
	})
	if err != nil {
		fmt.Fprintln(os.Stderr, "[GO FAIL] A2A message/send:", err)
		os.Exit(1)
	}
	task := a2aRes["result"].(map[string]any)["task"].(map[string]any)
	status := task["status"].(map[string]any)["state"]
	meta := task["metadata"].(map[string]any)["toolExecuted"]
	fmt.Printf("[GO PASS] A2A v1.0 message/send: state=%v tool=%v\n", status, meta)

	// 4. Microsoft NLWeb /ask
	q := url.QueryEscape("EXSPEEDITE QuickBooks Online $0-fee payment links")
	askRes, err := getJSON("/ask?query=" + q + "&mode=summarize&top_k=3")
	if err != nil {
		fmt.Fprintln(os.Stderr, "[GO FAIL] NLWeb /ask:", err)
		os.Exit(1)
	}
	results := askRes["results"].([]any)
	topURL := results[0].(map[string]any)["url"]
	fmt.Printf("[GO PASS] NLWeb /ask: corpus=%v top1=%v\n", askRes["totalCorpusIndexed"], topURL)
}
