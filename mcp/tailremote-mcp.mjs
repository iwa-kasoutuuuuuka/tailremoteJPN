#!/usr/bin/env node
/**
 * TailRemote MCP Server (Model Context Protocol over stdio, zero external dependencies).
 *
 * Compatible with Claude Desktop, Antigravity, Cursor, and any MCP stdio client.
 * Communicates with the local TailRemote host HTTP API (127.0.0.1:17581 / 127.0.0.1:7442)
 * and falls back to the `tailremote` CLI for host lifecycle commands (start / stop).
 */

import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const SERVER_NAME = 'tailremote-mcp';
const SERVER_VERSION = '2.1.0-jpn.1';
const DEFAULT_PROTOCOL_VERSION = '2024-11-05';
const DEFAULT_BASE_URLS = ['http://127.0.0.1:17581', 'http://127.0.0.1:7442'];
const MAX_LINE_BYTES = 64 * 1024;
const MAX_RESPONSE_BYTES = 1024 * 1024;

export function validateLocalBaseUrl(raw) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    throw new Error('TAILREMOTE_API_URL が有効な URL ではありません。');
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') {
    throw new Error('TAILREMOTE_API_URL は http または https のみ指定できます。');
  }
  const host = u.hostname.toLowerCase();
  if (host !== '127.0.0.1' && host !== 'localhost' && host !== '::1' && host !== '[::1]') {
    throw new Error('セキュリティのため、TAILREMOTE_API_URL はローカルホスト（127.0.0.1 / localhost）のみ許可されます。');
  }
  return u.origin;
}

export function resolveCandidateBaseUrls(env = process.env) {
  if (env.TAILREMOTE_API_URL && env.TAILREMOTE_API_URL.trim()) {
    return [validateLocalBaseUrl(env.TAILREMOTE_API_URL.trim())];
  }
  return DEFAULT_BASE_URLS;
}

export function resolveCliBinary(env = process.env, platform = process.platform) {
  if (env.TAILREMOTE_CLI && env.TAILREMOTE_CLI.trim()) {
    return env.TAILREMOTE_CLI.trim();
  }
  if (platform === 'win32') {
    const candidates = [
      env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, 'TailRemote', 'tailremote.com'),
      env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, 'Programs', 'TailRemote', 'tailremote.com'),
      env.ProgramFiles && path.join(env.ProgramFiles, 'TailRemote', 'tailremote.com'),
    ].filter(Boolean);
    for (const c of candidates) {
      if (existsSync(c)) return c;
    }
    return 'tailremote';
  }
  if (platform === 'darwin') {
    const appCli = '/Applications/TailRemote.app/Contents/MacOS/TailRemote';
    if (existsSync(appCli)) return appCli;
    return 'tailremote';
  }
  return 'tailremote';
}

export function createDefaultApiFetch(env = process.env) {
  const candidates = resolveCandidateBaseUrls(env);
  let activeBase = null;

  return async function apiFetch(method, apiPath, body = null, timeoutMs = 10000) {
    const order = activeBase
      ? [activeBase, ...candidates.filter((b) => b !== activeBase)]
      : candidates;

    let lastErr = null;
    for (const base of order) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const headers = { Origin: base };
        let payload;
        if (body !== null && body !== undefined) {
          headers['Content-Type'] = 'application/json';
          payload = JSON.stringify(body);
        }
        const res = await fetch(base + apiPath, {
          method,
          headers,
          body: payload,
          redirect: 'manual',
          signal: controller.signal,
        });
        if (res.status >= 300 && res.status < 400) {
          return {
            ok: false,
            status: res.status,
            json: { error: 'ローカルポートから予期しないリダイレクトが返されました。' },
            text: '',
            base,
          };
        }
        const contentLen = Number(res.headers.get('content-length') || 0);
        if (Number.isFinite(contentLen) && contentLen > MAX_RESPONSE_BYTES) {
          throw new Error('ローカル API の応答サイズが上限（1 MiB）を超えています。');
        }
        const text = await res.text();
        if (Buffer.byteLength(text, 'utf8') > MAX_RESPONSE_BYTES) {
          throw new Error('ローカル API の応答サイズが上限（1 MiB）を超えています。');
        }
        let json = null;
        if (text) {
          try {
            json = JSON.parse(text);
          } catch {}
        }
        activeBase = base;
        return { ok: res.ok, status: res.status, json, text, base };
      } catch (err) {
        lastErr = err;
      } finally {
        clearTimeout(timer);
      }
    }
    const reason = lastErr?.name === 'AbortError'
      ? 'ローカル TailRemote ホストへの接続がタイムアウトしました。'
      : 'TailRemote ホストが起動していません。先に tailremote_start を実行してください。';
    const e = new Error(reason);
    e.code = 'HOST_UNREACHABLE';
    throw e;
  };
}

export function createDefaultRunCli(env = process.env, platform = process.platform) {
  const bin = resolveCliBinary(env, platform);
  return function runCli(args, timeoutMs = 20000) {
    return new Promise((resolve, reject) => {
      execFile(bin, args, { timeout: timeoutMs, windowsHide: true }, (err, stdout, stderr) => {
        if (err) {
          const msg = (stderr || stdout || err.message || 'CLI 実行に失敗しました。').trim();
          const wrapped = new Error(msg);
          wrapped.code = err.code;
          reject(wrapped);
          return;
        }
        resolve({ stdout: String(stdout || '').trim(), stderr: String(stderr || '').trim() });
      });
    });
  };
}

export const TOOLS = [
  {
    name: 'tailremote_status',
    description: 'TailRemote ホストの稼働状態、接続用 URL、ダイレクト接続状態、ディスプレイ一覧、オンライン/オフラインのピア一覧を取得します。',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'tailremote_get_url',
    description: 'この PC にブラウザから接続するための HTTPS URL（Tailscale）およびダイレクト接続 URL（LAN / VPN）を取得します。',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'tailremote_start',
    description: 'TailRemote ホストをバックグラウンドで起動し、接続準備が完了するまで待機します。',
    inputSchema: {
      type: 'object',
      properties: {
        headless: {
          type: 'boolean',
          description: 'ウィンドウを表示せずヘッドレスで起動する場合は true（既定: true）',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'tailremote_stop',
    description: '実行中の TailRemote ホストを停止します。',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'tailremote_direct_config',
    description: 'ダイレクト接続（LAN / VPN モード）の有効化・無効化、ポート変更、またはアクセストークンの再生成を行います。',
    inputSchema: {
      type: 'object',
      properties: {
        enabled: {
          type: 'boolean',
          description: 'ダイレクト接続を有効にする場合は true、無効にする場合は false',
        },
        port: {
          type: 'integer',
          minimum: 1024,
          maximum: 65535,
          description: 'リッスンポート番号（1024〜65535、7443 と 17581 は使用不可）',
        },
        rotateToken: {
          type: 'boolean',
          description: 'true の場合、新しいアクセストークンを生成し既存の接続を切断します',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'tailremote_display_add',
    description: '仮想ディスプレイを作成、または指定した解像度へ変更します。',
    inputSchema: {
      type: 'object',
      properties: {
        width: {
          type: 'integer',
          minimum: 640,
          maximum: 7680,
          description: '横解像度（既定: 1920）',
        },
        height: {
          type: 'integer',
          minimum: 480,
          maximum: 4320,
          description: '縦解像度（既定: 1080）',
        },
        hiDPI: {
          type: 'boolean',
          description: 'macOS 等で 2x HiDPI (Retina) スケーリングを有効にする場合は true（既定: false）',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'tailremote_display_remove',
    description: '作成済みの仮想ディスプレイを削除します。',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'tailremote_wake',
    description: '同じ LAN 上のオフラインデバイスへ Wake-on-LAN パケットを送信してスリープ解除します。',
    inputSchema: {
      type: 'object',
      properties: {
        target: {
          type: 'string',
          description: '起動対象のピア名（ホスト名）または MAC アドレス（例: AA:BB:CC:DD:EE:FF）',
        },
        broadcast: {
          type: 'string',
          description: '任意のブロードキャスト IP アドレス（省略時は自動検出）',
        },
      },
      required: ['target'],
      additionalProperties: false,
    },
  },
  {
    name: 'tailremote_check_update',
    description: 'TailRemote ホストの新しいバージョンが利用可能か確認します。',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
];

const MAC_RE = /^([0-9a-fA-F]{2}[:-]){5}[0-9a-fA-F]{2}$/;
const SAFE_PEER_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/;

export function isValidIpv4(raw) {
  if (typeof raw !== 'string') return false;
  const parts = raw.split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => /^(?:0|[1-9]\d{0,2})$/.test(p) && Number(p) <= 255);
}

function okText(text) {
  return { content: [{ type: 'text', text }] };
}

function errText(text) {
  return { content: [{ type: 'text', text }], isError: true };
}

function formatApiError(res, fallback) {
  const detail = res.json?.error || res.text || fallback;
  return `${detail} (HTTP ${res.status})`;
}

export function createMcpServer({
  apiFetch = createDefaultApiFetch(),
  runCli = createDefaultRunCli(),
} = {}) {
  async function callTool(name, args = {}) {
    const a = args && typeof args === 'object' ? args : {};
    try {
      switch (name) {
        case 'tailremote_status': {
          const res = await apiFetch('GET', '/api/status');
          if (!res.ok) return errText(formatApiError(res, 'ホスト状態の取得に失敗しました。'));
          return okText(JSON.stringify(res.json ?? res.text, null, 2));
        }

        case 'tailremote_get_url': {
          const res = await apiFetch('GET', '/api/status');
          if (!res.ok) return errText(formatApiError(res, 'URL の取得に失敗しました。'));
          const st = res.json || {};
          const summary = {
            name: st.name || null,
            tailscaleUrl: st.url || null,
            directEnabled: Boolean(st.directNetwork?.enabled ?? st.direct?.enabled),
            directUrl: st.directNetwork?.url || st.direct?.url || null,
            directAddresses: st.directNetwork?.addresses || st.direct?.addresses || [],
            networkError: st.networkError || null,
          };
          return okText(JSON.stringify(summary, null, 2));
        }

        case 'tailremote_start': {
          const headless = a.headless !== false;
          const cliArgs = headless ? ['start', '--headless'] : ['start'];
          const { stdout } = await runCli(cliArgs, 25000);
          return okText(stdout || 'TailRemote ホストを起動しました。');
        }

        case 'tailremote_stop': {
          const { stdout } = await runCli(['stop'], 15000);
          return okText(stdout || 'TailRemote ホストを停止しました。');
        }

        case 'tailremote_direct_config': {
          const payload = {};
          if (typeof a.enabled === 'boolean') payload.enabled = a.enabled;
          if (a.port !== undefined) {
            const p = Number(a.port);
            if (!Number.isInteger(p) || p < 1024 || p > 65535 || p === 7443 || p === 17581) {
              return errText('ポートは 1024〜65535 の整数で指定してください（7443 と 17581 は使用不可）。');
            }
            payload.port = p;
          }
          if (a.rotateToken === true) {
            payload.rotateToken = true;
            payload.rotate = true;
          }
          if (Object.keys(payload).length === 0) {
            return errText('enabled, port, rotateToken のいずれか 1 つ以上を指定してください。');
          }
          const res = await apiFetch('POST', '/api/direct', payload, 10000);
          if (!res.ok) return errText(formatApiError(res, 'ダイレクト接続設定の更新に失敗しました。'));
          return okText(JSON.stringify(res.json ?? { ok: true }, null, 2));
        }

        case 'tailremote_display_add': {
          const width = a.width === undefined ? 1920 : Number(a.width);
          const height = a.height === undefined ? 1080 : Number(a.height);
          const hiDPI = Boolean(a.hiDPI);
          if (!Number.isInteger(width) || width < 640 || width > 7680 ||
              !Number.isInteger(height) || height < 480 || height > 4320) {
            return errText('解像度は幅 640〜7680、高さ 480〜4320 の整数で指定してください。');
          }
          const res = await apiFetch('POST', '/api/displays', { width, height, hiDPI }, 15000);
          if (!res.ok) return errText(formatApiError(res, '仮想ディスプレイの作成に失敗しました。'));
          return okText(JSON.stringify(res.json ?? { width, height, hiDPI }, null, 2));
        }

        case 'tailremote_display_remove': {
          const res = await apiFetch('DELETE', '/api/displays/virtual', null, 15000);
          if (!res.ok) return errText(formatApiError(res, '仮想ディスプレイの削除に失敗しました。'));
          return okText(JSON.stringify(res.json ?? { removed: true }, null, 2));
        }

        case 'tailremote_wake': {
          const target = typeof a.target === 'string' ? a.target.trim() : '';
          if (!target || target.length > 128 || (!MAC_RE.test(target) && !SAFE_PEER_RE.test(target))) {
            return errText('起動対象は有効なピア名（英数字・._-）または MAC アドレス（AA:BB:CC:DD:EE:FF）で指定してください。');
          }
          const payload = MAC_RE.test(target) ? { mac: target } : { peer: target };
          if (a.broadcast !== undefined) {
            const b = String(a.broadcast).trim();
            if (!isValidIpv4(b)) {
              return errText('broadcast は有効な IPv4 アドレス（各オクテット 0〜255）で指定してください。');
            }
            payload.broadcast = b;
          }
          const res = await apiFetch('POST', '/api/wake', payload, 15000);
          if (!res.ok) return errText(formatApiError(res, 'Wake-on-LAN パケットの送信に失敗しました。'));
          return okText(JSON.stringify(res.json ?? { sent: true, target }, null, 2));
        }

        case 'tailremote_check_update': {
          const res = await apiFetch('POST', '/api/update/check', { manual: true }, 15000);
          if (!res.ok) return errText(formatApiError(res, 'アップデートの確認に失敗しました。'));
          return okText(JSON.stringify(res.json ?? { ok: true }, null, 2));
        }

        default:
          return errText(`未対応のツールです: ${name}`);
      }
    } catch (err) {
      return errText(err?.message || String(err));
    }
  }

  async function handleMessage(msg) {
    if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0') {
      return {
        jsonrpc: '2.0',
        id: msg?.id ?? null,
        error: { code: -32600, message: 'Invalid Request' },
      };
    }

    const { id, method, params } = msg;
    const isNotification = id === undefined;

    if (method === 'notifications/initialized' || method === 'notifications/cancelled') {
      return null;
    }

    if (method === 'initialize') {
      const requestedVersion = typeof params?.protocolVersion === 'string'
        ? params.protocolVersion
        : DEFAULT_PROTOCOL_VERSION;
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: requestedVersion,
          capabilities: {
            tools: {},
          },
          serverInfo: {
            name: SERVER_NAME,
            version: SERVER_VERSION,
          },
        },
      };
    }

    if (method === 'ping') {
      return { jsonrpc: '2.0', id, result: {} };
    }

    if (method === 'tools/list') {
      return {
        jsonrpc: '2.0',
        id,
        result: { tools: TOOLS },
      };
    }

    if (method === 'tools/call') {
      const toolName = params?.name;
      if (typeof toolName !== 'string' || !toolName) {
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32602, message: 'Missing tool name' },
        };
      }
      const result = await callTool(toolName, params?.arguments);
      return { jsonrpc: '2.0', id, result };
    }

    if (isNotification) return null;

    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    };
  }

  return { handleMessage, callTool };
}

function runStdio() {
  const server = createMcpServer();
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  let chain = Promise.resolve();

  async function processLine(line) {
    if (Buffer.byteLength(line, 'utf8') > MAX_LINE_BYTES) {
      process.stdout.write(JSON.stringify({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32600, message: 'Request too large' },
      }) + '\n');
      return;
    }
    const trimmed = line.trim();
    if (!trimmed) return;
    let msg;
    try {
      msg = JSON.parse(trimmed);
    } catch {
      process.stdout.write(JSON.stringify({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: 'Parse error' },
      }) + '\n');
      return;
    }
    const response = await server.handleMessage(msg);
    if (response !== null) {
      process.stdout.write(JSON.stringify(response) + '\n');
    }
  }

  rl.on('line', (line) => {
    chain = chain.then(() => processLine(line)).catch((err) => {
      process.stdout.write(JSON.stringify({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32603, message: err?.message || 'Internal error' },
      }) + '\n');
    });
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  runStdio();
}
