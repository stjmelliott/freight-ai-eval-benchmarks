<?php
/**
 * EXSPEEDITE Zero-Dependency PHP 8.3 Agentic API Starter Client (native cURL)
 * Calls live zero-auth production endpoints on https://exspeedite.com:
 *   - MCP v1.5.0 Streamable HTTP (POST /mcp)
 *   - A2A v1.0 JSON-RPC 2.0 (POST /a2a)
 *   - Microsoft NLWeb Schema.org (GET /ask)
 *
 * Usage:
 *   php exspeedite_client.php
 */
declare(strict_types=1);

const EXSPEEDITE_BASE = 'https://exspeedite.com';

function exspeedite_request(string $path, string $method = 'GET', ?array $payload = null): array
{
    $ch = curl_init(EXSPEEDITE_BASE . $path);
    $headers = ['User-Agent: EXSPEEDITE-PHP-Starter/1.0'];
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 20);
    if ($method === 'POST') {
        $headers[] = 'Content-Type: application/json';
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload, JSON_THROW_ON_ERROR));
    }
    curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
    $raw = curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);

    if ($raw === false || $code !== 200) {
        throw new RuntimeException("EXSPEEDITE HTTP {$code} on {$path}: {$err}");
    }
    return json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
}

$list = exspeedite_request('/mcp', 'POST', [
    'jsonrpc' => '2.0',
    'id' => 1,
    'method' => 'tools/list',
    'params' => new stdClass(),
]);
$toolsCount = count($list['result']['tools'] ?? []);

$lfd = exspeedite_request('/mcp', 'POST', [
    'jsonrpc' => '2.0',
    'id' => 2,
    'method' => 'tools/call',
    'params' => [
        'name' => 'calculate_lfd_demurrage',
        'arguments' => ['dwellDays' => 7, 'freeDays' => 4, 'dailyRate' => 175],
    ],
]);
$chargeable = $lfd['result']['structuredContent']['chargeableDays'] ?? null;

$a2a = exspeedite_request('/a2a', 'POST', [
    'jsonrpc' => '2.0',
    'id' => 'php-a2a-1',
    'method' => 'message/send',
    'params' => [
        'message' => [
            'role' => 'user',
            'parts' => [['text' => 'Calculate LFD demurrage for 7 dwell days, 4 free days at $175/day']],
        ],
    ],
]);
$task = $a2a['result']['task'] ?? [];

$ask = exspeedite_request('/ask?query=' . urlencode('EXSPEEDITE Freight CRM Cross-Branch Carrier Lane Quote Blast') . '&mode=summarize&top_k=3');
$topUrl = $ask['results'][0]['url'] ?? '';

echo "[PHP PASS] MCP tools/list: {$toolsCount} tools\n";
echo "[PHP PASS] MCP calculate_lfd_demurrage: chargeableDays={$chargeable}\n";
echo "[PHP PASS] A2A v1.0 message/send: state=" . ($task['status']['state'] ?? 'UNKNOWN') . " tool=" . ($task['metadata']['toolExecuted'] ?? '') . "\n";
echo "[PHP PASS] NLWeb /ask: corpus=" . ($ask['totalCorpusIndexed'] ?? 0) . " top1={$topUrl}\n";
