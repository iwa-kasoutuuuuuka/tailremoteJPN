# TailRemote MCP サーバー (`tailremote-mcp`)

Claude Desktop、Antigravity、Cursor などの MCP（Model Context Protocol）対応 AI クライアントから、TailRemote ホストを自然言語で操作するための**外部依存ゼロ（Node.js 18+ のみ）** stdio MCP サーバーです。

`npm install` は一切不要で、`node mcp/tailremote-mcp.mjs` を登録するだけで即座に利用できます。

## 提供ツール一覧（9 ツール）

| ツール名 | 機能 |
| :--- | :--- |
| `tailremote_status` | ホスト稼働状態、URL、ダイレクト接続、ディスプレイ、オンライン/オフラインピア一覧を取得 |
| `tailremote_get_url` | 接続用 HTTPS URL（Tailscale）とダイレクト接続 URL（LAN / VPN）を取得 |
| `tailremote_start` | TailRemote ホストをバックグラウンド起動（`headless: true` 既定） |
| `tailremote_stop` | 稼働中の TailRemote ホストを停止 |
| `tailremote_direct_config` | ダイレクト接続（LAN / VPN）の ON/OFF、ポート変更、アクセストークン再生成 |
| `tailremote_display_add` | 仮想ディスプレイの作成・解像度変更（`width`, `height`, `hiDPI`） |
| `tailremote_display_remove` | 仮想ディスプレイの削除 |
| `tailremote_wake` | 同じ LAN 上のオフライン PC へ Wake-on-LAN（スリープ解除）送信 |
| `tailremote_check_update` | ホストのアップデート確認 |

## Claude Desktop での設定方法

設定ファイル（Windows: `%APPDATA%\Claude\claude_desktop_config.json` / macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`）に以下を追記し、Claude Desktop を再起動してください。

```json
{
  "mcpServers": {
    "tailremote": {
      "command": "node",
      "args": ["E:/NetGD/tailremoteJPN/mcp/tailremote-mcp.mjs"]
    }
  }
}
```

## Antigravity での設定方法

Antigravity の MCP 設定（`mcp_config.json`）に以下を追記してください。

```json
{
  "mcpServers": {
    "tailremote": {
      "command": "node",
      "args": ["E:/NetGD/tailremoteJPN/mcp/tailremote-mcp.mjs"]
    }
  }
}
```

> **環境変数（任意）:**
> - `TAILREMOTE_API_URL`: ローカル API URL を明示指定（セキュリティのため `127.0.0.1` / `localhost` のみ許可。既定は `127.0.0.1:17581` → `127.0.0.1:7442` 自動検出）
> - `TAILREMOTE_CLI`: `tailremote` CLI 実行ファイルのパスを明示指定（未指定時は自動検出）
