import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  TOOLS,
  createMcpServer,
  isValidIpv4,
  validateLocalBaseUrl,
} from '../mcp/tailremote-mcp.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MCP_ENTRY = path.resolve(__dirname, '..', 'mcp', 'tailremote-mcp.mjs');

test('validateLocalBaseUrl allows localhost and rejects remote hosts', () => {
  assert.equal(validateLocalBaseUrl('http://127.0.0.1:17581'), 'http://127.0.0.1:17581');
  assert.equal(validateLocalBaseUrl('http://localhost:7442/api'), 'http://localhost:7442');
  assert.throws(() => validateLocalBaseUrl('https://evil.example.com:17581'));
  assert.throws(() => validateLocalBaseUrl('file:///etc/passwd'));
});

test('MCP JSON-RPC handshake, ping, and tools/list', async () => {
  const server = createMcpServer({
    apiFetch: async () => ({ ok: true, status: 200, json: {} }),
    runCli: async () => ({ stdout: '', stderr: '' }),
  });

  const init = await server.handleMessage({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: { protocolVersion: '2025-03-26', clientInfo: { name: 'test', version: '1.0' } },
  });
  assert.equal(init.id, 1);
  assert.equal(init.result.protocolVersion, '2025-03-26');
  assert.equal(init.result.serverInfo.name, 'tailremote-mcp');

  const notif = await server.handleMessage({ jsonrpc: '2.0', method: 'notifications/initialized' });
  assert.equal(notif, null);

  const ping = await server.handleMessage({ jsonrpc: '2.0', id: 2, method: 'ping' });
  assert.deepEqual(ping.result, {});

  const list = await server.handleMessage({ jsonrpc: '2.0', id: 3, method: 'tools/list' });
  assert.equal(list.result.tools.length, TOOLS.length);
  assert.ok(list.result.tools.some((t) => t.name === 'tailremote_status'));
});

test('MCP tools dispatch expected local API payloads and CLI args', async () => {
  const apiCalls = [];
  const cliCalls = [];
  const server = createMcpServer({
    apiFetch: async (method, apiPath, body) => {
      apiCalls.push({ method, apiPath, body });
      if (apiPath === '/api/status') {
        return {
          ok: true,
          status: 200,
          json: {
            name: 'MyPC',
            url: 'https://mypc.ts.net:7443',
            directNetwork: { enabled: true, url: 'http://192.168.1.10:17582/?token=abc', addresses: ['192.168.1.10'] },
          },
        };
      }
      return { ok: true, status: 200, json: { ok: true } };
    },
    runCli: async (args) => {
      cliCalls.push(args);
      return { stdout: 'OK', stderr: '' };
    },
  });

  const urlRes = await server.callTool('tailremote_get_url', {});
  assert.ok(!urlRes.isError);
  const parsedUrl = JSON.parse(urlRes.content[0].text);
  assert.equal(parsedUrl.tailscaleUrl, 'https://mypc.ts.net:7443');
  assert.equal(parsedUrl.directEnabled, true);

  const startRes = await server.callTool('tailremote_start', { headless: true });
  assert.ok(!startRes.isError);
  assert.deepEqual(cliCalls[0], ['start', '--headless']);

  const stopRes = await server.callTool('tailremote_stop', {});
  assert.ok(!stopRes.isError);
  assert.deepEqual(cliCalls[1], ['stop']);

  const dirRes = await server.callTool('tailremote_direct_config', { enabled: true, port: 18000, rotateToken: true });
  assert.ok(!dirRes.isError);
  assert.deepEqual(apiCalls.at(-1), {
    method: 'POST',
    apiPath: '/api/direct',
    body: { enabled: true, port: 18000, rotateToken: true, rotate: true },
  });

  const dispAdd = await server.callTool('tailremote_display_add', { width: 2560, height: 1440, hiDPI: true });
  assert.ok(!dispAdd.isError);
  assert.deepEqual(apiCalls.at(-1), {
    method: 'POST',
    apiPath: '/api/displays',
    body: { width: 2560, height: 1440, hiDPI: true },
  });

  const dispRm = await server.callTool('tailremote_display_remove', {});
  assert.ok(!dispRm.isError);
  assert.deepEqual(apiCalls.at(-1), { method: 'DELETE', apiPath: '/api/displays/virtual', body: null });

  const wakeMac = await server.callTool('tailremote_wake', { target: 'AA:BB:CC:DD:EE:FF', broadcast: '192.168.1.255' });
  assert.ok(!wakeMac.isError);
  assert.deepEqual(apiCalls.at(-1), {
    method: 'POST',
    apiPath: '/api/wake',
    body: { mac: 'AA:BB:CC:DD:EE:FF', broadcast: '192.168.1.255' },
  });

  const wakePeer = await server.callTool('tailremote_wake', { target: 'desktop-win' });
  assert.ok(!wakePeer.isError);
  assert.deepEqual(apiCalls.at(-1), {
    method: 'POST',
    apiPath: '/api/wake',
    body: { peer: 'desktop-win' },
  });

  const upd = await server.callTool('tailremote_check_update', {});
  assert.ok(!upd.isError);
  assert.deepEqual(apiCalls.at(-1), { method: 'POST', apiPath: '/api/update/check', body: { manual: true } });
});

test('MCP tools validate invalid arguments safely', async () => {
  const server = createMcpServer({
    apiFetch: async () => { throw new Error('should not be called'); },
    runCli: async () => { throw new Error('should not be called'); },
  });

  assert.equal((await server.callTool('tailremote_direct_config', { port: 7443 })).isError, true);
  assert.equal((await server.callTool('tailremote_direct_config', { port: 17581 })).isError, true);
  assert.equal((await server.callTool('tailremote_direct_config', {})).isError, true);
  assert.equal((await server.callTool('tailremote_display_add', { width: 100, height: 100 })).isError, true);
  assert.equal((await server.callTool('tailremote_wake', { target: '' })).isError, true);
  assert.equal((await server.callTool('tailremote_wake', { target: '--evil-flag' })).isError, true);
  assert.equal((await server.callTool('tailremote_wake', { target: 'pc\ninjected' })).isError, true);
  assert.equal((await server.callTool('tailremote_wake', { target: 'pc', broadcast: '999.999.999.999' })).isError, true);
  assert.equal((await server.callTool('tailremote_wake', { target: 'pc', broadcast: 'bad-ip' })).isError, true);
  assert.equal(isValidIpv4('192.168.1.255'), true);
  assert.equal(isValidIpv4('256.0.0.1'), false);
  assert.equal(isValidIpv4('01.2.3.4'), false);
});

test('MCP E2E subprocess talks to a real local HTTP mock host with Origin check and rejects oversized lines', async () => {
  const received = [];
  const mockHost = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      received.push({ method: req.method, url: req.url, origin: req.headers.origin, body });
      if (req.headers.origin !== `http://127.0.0.1:${mockHost.address().port}`) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Forbidden origin' }));
        return;
      }
      if (req.url === '/api/status') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ name: 'TestHost', url: 'https://testhost.ts.net:7443', displays: [] }));
        return;
      }
      if (req.url === '/api/direct') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ enabled: true, port: 18100 }));
        return;
      }
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Not found' }));
    });
  });

  await new Promise((resolve) => mockHost.listen(0, '127.0.0.1', resolve));
  const port = mockHost.address().port;

  try {
    const child = spawn(process.execPath, [MCP_ENTRY], {
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, TAILREMOTE_API_URL: `http://127.0.0.1:${port}` },
    });
    const responses = [];
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('MCP E2E timed out')), 5000);
      let buf = '';
      child.stdout.on('data', (chunk) => {
        buf += chunk.toString('utf8');
        let idx;
        while ((idx = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, idx).trim();
          buf = buf.slice(idx + 1);
          if (line) responses.push(JSON.parse(line));
          if (responses.length >= 4) {
            clearTimeout(timer);
            resolve();
          }
        }
      });
      child.on('error', reject);
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05' } }) + '\n');
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'tailremote_status', arguments: {} } }) + '\n');
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'tailremote_direct_config', arguments: { enabled: true, port: 18100 } } }) + '\n');
      child.stdin.write('{"jsonrpc":"2.0","id":4,"pad":"' + 'A'.repeat(70000) + '"}\n');
      child.stdin.end();
    });
    child.kill();

    assert.equal(responses[0].result.serverInfo.name, 'tailremote-mcp');
    const st = JSON.parse(responses[1].result.content[0].text);
    assert.equal(st.name, 'TestHost');
    assert.equal(st.url, 'https://testhost.ts.net:7443');
    const dir = JSON.parse(responses[2].result.content[0].text);
    assert.equal(dir.enabled, true);
    assert.equal(dir.port, 18100);
    assert.equal(responses[3].error.code, -32600);
    assert.equal(received[0].origin, `http://127.0.0.1:${port}`);
  } finally {
    mockHost.close();
  }
});

test('MCP stdio subprocess responds to initialize and tools/list', async () => {
  const child = spawn(process.execPath, [MCP_ENTRY], { stdio: ['pipe', 'pipe', 'pipe'] });
  const lines = [];
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('MCP subprocess timed out')), 5000);
    let buf = '';
    child.stdout.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      let idx;
      while ((idx = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, idx).trim();
        buf = buf.slice(idx + 1);
        if (line) lines.push(JSON.parse(line));
        if (lines.length >= 2) {
          clearTimeout(timer);
          resolve();
        }
      }
    });
    child.on('error', reject);
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05' } }) + '\n');
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }) + '\n');
    child.stdin.end();
  });
  child.kill();
  assert.equal(lines[0].id, 1);
  assert.equal(lines[0].result.serverInfo.name, 'tailremote-mcp');
  assert.equal(lines[1].id, 2);
  assert.equal(lines[1].result.tools.length, TOOLS.length);
});
