// EXSPEEDITE Zero-Dependency C# / .NET 8 Agentic API Starter Client (System.Net.Http)
// Calls live zero-auth production endpoints on https://exspeedite.com:
//   - MCP v1.5.0 Streamable HTTP (POST /mcp)
//   - A2A v1.0 JSON-RPC 2.0 (POST /a2a)
//   - Microsoft NLWeb Schema.org (GET /ask)
//
// Usage (.NET 8+ console app):
//   dotnet run

using System;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;

namespace Exspeedite.Starter;

public static class ExspeediteClient
{
    private const string BaseUrl = "https://exspeedite.com";
    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(20) };

    private static async Task<JsonDocument> PostJsonAsync(string path, object payload)
    {
        using var req = new HttpRequestMessage(HttpMethod.Post, BaseUrl + path)
        {
            Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
        };
        req.Headers.UserAgent.ParseAdd("EXSPEEDITE-DotNet-Starter/1.0");
        using var res = await Http.SendAsync(req);
        res.EnsureSuccessStatusCode();
        var raw = await res.Content.ReadAsStringAsync();
        return JsonDocument.Parse(raw);
    }

    private static async Task<JsonDocument> GetJsonAsync(string path)
    {
        using var req = new HttpRequestMessage(HttpMethod.Get, BaseUrl + path);
        req.Headers.UserAgent.ParseAdd("EXSPEEDITE-DotNet-Starter/1.0");
        using var res = await Http.SendAsync(req);
        res.EnsureSuccessStatusCode();
        var raw = await res.Content.ReadAsStringAsync();
        return JsonDocument.Parse(raw);
    }

    public static async Task Main()
    {
        // 1. MCP v1.5.0 tools/list
        using var listDoc = await PostJsonAsync("/mcp", new { jsonrpc = "2.0", id = 1, method = "tools/list", @params = new { } });
        var toolsCount = listDoc.RootElement.GetProperty("result").GetProperty("tools").GetArrayLength();
        Console.WriteLine($"[C# PASS] MCP tools/list: {toolsCount} tools");

        // 2. MCP v1.5.0 tools/call (calculate_lfd_demurrage)
        using var callDoc = await PostJsonAsync("/mcp", new
        {
            jsonrpc = "2.0",
            id = 2,
            method = "tools/call",
            @params = new { name = "calculate_lfd_demurrage", arguments = new { dwellDays = 7, freeDays = 4, dailyRate = 175 } }
        });
        var chargeable = callDoc.RootElement.GetProperty("result").GetProperty("structuredContent").GetProperty("chargeableDays").GetInt32();
        Console.WriteLine($"[C# PASS] MCP calculate_lfd_demurrage: chargeableDays={chargeable}");

        // 3. A2A v1.0 message/send
        using var a2aDoc = await PostJsonAsync("/a2a", new
        {
            jsonrpc = "2.0",
            id = "cs-a2a-1",
            method = "message/send",
            @params = new
            {
                message = new
                {
                    role = "user",
                    parts = new[] { new { text = "Calculate LFD demurrage for 7 dwell days, 4 free days at $175/day" } }
                }
            }
        });
        var task = a2aDoc.RootElement.GetProperty("result").GetProperty("task");
        var state = task.GetProperty("status").GetProperty("state").GetString();
        var tool = task.GetProperty("metadata").GetProperty("toolExecuted").GetString();
        Console.WriteLine($"[C# PASS] A2A v1.0 message/send: state={state} tool={tool}");

        // 4. Microsoft NLWeb /ask
        var q = Uri.EscapeDataString("EXSPEEDITE Freight CRM Cross-Branch Carrier Lane Quote Blast");
        using var askDoc = await GetJsonAsync($"/ask?query={q}&mode=summarize&top_k=3");
        var corpus = askDoc.RootElement.GetProperty("totalCorpusIndexed").GetInt32();
        var topUrl = askDoc.RootElement.GetProperty("results")[0].GetProperty("url").GetString();
        Console.WriteLine($"[C# PASS] NLWeb /ask: corpus={corpus} top1={topUrl}");
    }
}
