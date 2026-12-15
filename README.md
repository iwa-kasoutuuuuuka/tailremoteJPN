<div align="center">

<br />

<img src="docs/assets/logo.png" width="88" height="88" alt="TailRemote" />

# TailRemote (日本語版 / tailremoteJPN)

**最速のリモートデスクトップ。0.5 MB ネイティブホスト（macOS · Windows · Omarchy）、超低遅延・滑らか、Tailscale & LAN 対応。**

[Parsec・Moonlight・RDP・RustDesk・TeamViewer・AnyDesk 等とのベンチマーク比較 1 位 →](https://tailremote.com/blog/fastest-remote-desktop-benchmark)

**[⬇ Windows 配布用 ZIP を直接ダウンロード](https://github.com/iwa-kasoutuuuuuka/tailremoteJPN/releases/latest/download/TailRemote-windows-x64.zip)** &nbsp;·&nbsp; **[📖 イラスト付き詳細ガイド (HTML)](docs/guide.html)** &nbsp;·&nbsp; **[リリース一覧](https://github.com/iwa-kasoutuuuuuka/tailremoteJPN/releases/latest)** &nbsp;·&nbsp; **[SKILL.md](SKILL.md)**

<sub>
<b>日本語</b> ·
<a href="docs/i18n/README.en.md">English</a> ·
<a href="docs/i18n/README.zh-CN.md">简体中文</a> ·
<a href="docs/i18n/README.zh-TW.md">繁體中文</a> ·
<a href="docs/i18n/README.ko.md">한국어</a> ·
<a href="docs/i18n/README.de.md">Deutsch</a> ·
<a href="docs/i18n/README.fr.md">Français</a> ·
<a href="docs/i18n/README.es.md">Español</a> ·
<a href="docs/i18n/README.pt.md">Português</a>
</sub>

<br /><br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/hero-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/hero-light.svg" />
  <img src="docs/assets/hero-dark.svg" width="900" alt="TailRemote: 0.5 MB 未満の macOS・Windows・Omarchy (Arch Linux · Hyprland) ネイティブホストから最大 120fps ハードウェア HEVC を P2P WebRTC で任意のブラウザへ配信" />
</picture>

</div>

<br />

> 現代のブラウザはすでに WebRTC 上でハードウェア HEVC デコードに対応し、端末間には暗号化された WireGuard トンネルがあります。それでも従来のリモートデスクトップは、100 MB の Electron クライアントやクラウドアカウント、第三者リレーを要求します。
>
> **TailRemote は、そこに欠けていた 0.5 MB のネイティブホストです。** macOS、Windows、または Omarchy（Arch Linux · Hyprland）に導入し、PC・iPad・スマートフォンのブラウザでリンクを開くか QR コードを読み取るだけで、最大 120fps の P2P 接続が始まります。

<br />

## クイックスタート

AI エージェントにインストールを任せる場合：

```text
https://tailremote.com/SKILL.md を読んで、このマシンに TailRemote をインストールしてください。
```

手動でインストールする場合：

| プラットフォーム | 要件 | 直接ダウンロード |
| :--- | :--- | :--- |
| **macOS** | macOS 13.0+ (Apple Silicon) | [TailRemote-arm64.dmg](https://github.com/LewisOrton/tailremote/releases/latest/download/TailRemote-arm64.dmg) (0.52 MB) · [R2 ミラー](https://dl.tailremote.com/releases/latest/TailRemote-arm64.dmg) |
| **Windows（日本語版・高速化済み）** | Windows 10 / 11 (x64) | **[TailRemote-windows-x64.zip (配布用ポータブル ZIP · 0.59 MB)](https://github.com/iwa-kasoutuuuuuka/tailremoteJPN/releases/latest/download/TailRemote-windows-x64.zip)** · [TailRemote-windows-x64-setup.exe (単一ファイルインストーラー · 0.47 MB)](https://github.com/iwa-kasoutuuuuuka/tailremoteJPN/releases/latest/download/TailRemote-windows-x64-setup.exe) |
| **Omarchy** | Arch Linux · Hyprland (x86_64) | [Arch `.pkg.tar.zst`](https://github.com/LewisOrton/tailremote/releases/latest) (~293 KB) · `pacman -U tailremote-*.pkg.tar.zst` |

1. **ホストを導入** - macOS では **TailRemote.app** を `/Applications` にドラッグして**画面収録**と**アクセシビリティ**を許可します。Windows では単一ファイルインストーラーを実行します（詳細は [windows/README.md](windows/README.md)）。Omarchy（Arch Linux · Hyprland）では `sudo pacman -U tailremote-*.pkg.tar.zst` でパッケージを導入し、`systemctl --user enable --now tailremote-host.service` でユーザーサービスを有効化します。
2. **HTTPS 証明書を有効化** - [Tailscale 管理コンソール](https://login.tailscale.com/admin/dns) で HTTPS 証明書を有効にするか、TailRemote を **LAN / VPN** モードへ切り替えます（ローカル LAN、Headscale、NetBird、ZeroTier、カスタム WireGuard 対応）。
3. **接続** - 任意のブラウザで `https://<your-machine>.ts.net:7443` を開くか、TailRemote ウィンドウの QR コードを読み取ります。専用ビューアーアプリは不要です（Tailscale モードでは閲覧端末が tailnet に接続済みである必要があり、LAN / VPN モードではそのまま開けます）。

> **厳格な Tailscale ACL / ファイアウォール環境:** Web UI は `tcp:7443`、WebRTC メディアは動的な P2P UDP（`udp:*`）を使用します。ICE が `checking` で止まらないよう、ビューアーからホストへの両方の通信を許可してください。

> **詳しい使い方・画面操作・タッチ操作・トラブルシューティングは [📖 イラスト付き詳細ガイド (`docs/guide.html`)](docs/guide.html) をご覧ください。**（操作側端末はブラウザのみでアプリ不要です）

<br />

## Tailscale とは？なぜ必要なのか？

**Tailscale（テイルスケール）** は、離れた場所にある自分の PC・スマホ・タブレット同士を、**まるで同じ自宅 Wi-Fi（LAN）に繋いでいるかのように安全に直接つなげる無料の仮想プライベートネットワーク（VPN）** です（個人利用は最大 100 台・3 ユーザーまで無料）。

### なぜ TailRemote で Tailscale を使うのか？

| 課題 | Tailscale を使うことで解決できること |
| :--- | :--- |
| **外出先から自宅 PC に届かない** | ルーターのポート開放や固定 IP アドレスなしで、外出先（カフェ・4G/5G 回線等）から自宅 PC へ直接 P2P 接続できます。 |
| **セキュリティと認証が難しい** | 最新の WireGuard 暗号化に加え、**自分のアカウントでログインした端末だけ**しか接続できないため、インターネット上に無防備に公開するリスクがありません。 |
| **ブラウザの HTTPS / WebRTC 要件** | Tailscale の HTTPS 証明書機能により、警告なしの正規 `https://*.ts.net` で接続でき、クリップボード同期や全画面表示などのブラウザ機能がフル動作します。 |

- **自宅の同じ Wi-Fi / LAN 内だけで使う場合**: Tailscale は**不要**です。TailRemote の **`LAN / VPN`（ダイレクト接続）** モードを ON にするだけで即座に接続できます。
- **外出先から安全に自宅 PC を操作したい場合**: [Tailscale](https://tailscale.com/download) をホスト PC と操作側端末に入れて同じアカウントでログインしてください。

<br />

## `tailremoteJPN` の主な強化点（完全日本語化 &amp; 高速化）

- **全プラットフォーム完全日本語化**:
  - **Web ビューアー (`web/`)**: 欠落キー・診断パネル・AI 診断プロンプト・ホスト API エラーメッセージまで全 159 キーを完全日本語化。
  - **Windows (`windows/`)**: パネル・技術的エラー（全 114 キー）・UIA アクセシビリティ名・インストーラー（ブートストラップ含む）・Windows サービス表示名・CLI ヘルプを日本語化。
  - **macOS (`macos/`)**: 拡張エラー辞書・Tailscale 前提エラー・AI 診断プロンプト・CLI ヘルプを日本語化。
  - **Linux / Omarchy (`linux/`)**: 新規軽量 C11 i18n 層（`tr_panel_i18n.h`）を導入し、Wayland Hub UI・トースト・AI 診断・`.desktop`・Waybar スクリプト・CLI ヘルプを日本語化。
- **高速化・低遅延最適化（フェーズ 1 &amp; フェーズ 2）**:
  - **接続高速化 (TTFF)**: Web ビューアーのリフレッシュレート計測待機（125〜400 ms）を撤廃＋キャッシュ化、HEVC コーデックプローブを `Promise.all` 並列化＋インメモリキャッシュ化。
  - **TailRTC 高速化**: 初回ピア発見時の即時 STUN RTT 計測で初期 BWE 帯域・WAN ペーシングを最適化、Windows CNG AES-CTR を 1 パケット＝1 回の `BCryptEncrypt` バッチ暗号化へ統合、Annex B スキャンを `memchr` 高速化、RTX 未使用時の履歴コピーを省略。
  - **Web 入力応答性**: 非信頼マウスチャネルの信頼チャネル待機を解除し、クリーン回線での 120Hz ドラッグ追従性を向上。
  - **Windows ホスト最適化**: DXGI カーソル移動のみフレームのフル画面コピー／エンコード回避、不要な `lastFrame_` フルコピー撤廃、色変換定数バッファ差分更新、H.264 長 GOP 化＆低遅延 MFT 設定再適用＆出力バッファ再利用、`Input.cpp` の仮想画面サイズキャッシュ＆`SendInput` バッチ化、WASAPI ループバックの Float32 直接 `tailopus_encode_float()` 化。
- **セキュリティ強化 & 検証済み**:
  - **MCP サーバー堅牢化 (`mcp/tailremote-mcp.mjs`)**: ローカルホスト限定検証（SSRF 防止）、`Origin` ヘッダー必須付与、リダイレクト拒否、1 行 64 KiB / 応答 1 MiB 上限（DoS 防止）、厳密な IPv4 オクテット・ピア名・ポート検証、stdio リクエストの直列キュー化による競合状態防止、`execFile` によるシェル非経由実行。
  - **自動テスト検証**: Web & MCP 単体＋実 HTTP 結合テスト **80 / 80 パス**、Windows x64 ビルド・単体テスト・HTTP 契約テストパス、Linux ホストビルド・テストパス、TailRTC C 単体テスト（ASan/UBSan）パス。

<br />

## 他ツールとの比較

| | **TailRemote** | TeamViewer / AnyDesk | RustDesk | Parsec | Moonlight + Sunshine |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **ブラウザ操作（クライアント不要）** | **対応（任意ブラウザ）** | Web（アカウント / クラウド必須） | Web（Pro / プレビュー） | 非対応 | 非対応 |
| **ホスト容量** | **0.52 MB** macOS / **0.49 MB** Win / **~293 KB** Omarchy | ~100-200 MB+ | ~20-40 MB | ~25-70 MB | ~40-100+ MB |
| **ベンダー中継・課金壁なし** | **対応**（AGPL-3.0 / Tailscale・LAN） | 非対応（商用制限・有料） | 自前構築または中継 | アカウント / Warp 有料 | **対応**（LAN / VPN） |
| **最大 120fps ハードウェア HEVC** | **対応** | 非対応（オフィス向け） | 一部対応 | **対応** | **対応** |
| **仮想ディスプレイ + 解像度一致** | **対応**（ネイティブ / 1クリック VDD） | 制限あり / 有料 | 手動設定 | 有料（Warp） | 手動設定 |
| **ロック画面 / UAC リモート解除** | **対応**（ネイティブサービス） | **対応** | **対応** | 制限あり | **対応** |
| **Agent 対応 CLI + `SKILL.md`** | **対応** | 非対応 | 非対応 | 非対応 | 非対応 |
| **非技術者向けアドホック支援** | 非対応（Tailscale または LAN/VPN 必須） | **対応** | **対応** | アカウント必須 | 非対応（LAN / VPN） |
| **Linux ホスト** | **対応**（Omarchy · Arch / Hyprland） | **対応** | **対応** | クライアントのみ | **対応** |
| **HDR / 4:4:4 / ゲームパッド** | 非対応（4:2:0 SDR デスクトップ向け） | 非対応 | 非対応 | **対応**（4:4:4 有料） | **対応** |

<br />

## 技術アーキテクチャ

<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/arch-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/arch-light.svg" />
  <img src="docs/assets/arch-dark.svg" width="900" alt="TailRemote ゼロリレー P2P アーキテクチャ：任意のブラウザから Tailscale WireGuard または LAN 経由で macOS・Windows・Omarchy ホストへ WebRTC DTLS/SRTP で直接接続" />
</picture>
<br /><br />
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/stack-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/stack-light.svg" />
  <img src="docs/assets/stack-dark.svg" width="900" alt="TailRemote ゼロフレームワーク・ネイティブ構成：ScreenCaptureKit・DXGI・Hyprland キャプチャ、VideoToolbox・NVENC/AMF/QSV・VA-API ハードウェア HEVC、独自 TailRTC を採用（Electron / Qt 不使用）" />
</picture>
<br /><br />
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://tailremote.com/api/size-history.svg?theme=dark" />
  <source media="(prefers-color-scheme: light)" srcset="https://tailremote.com/api/size-history.svg?theme=light" />
  <img src="https://tailremote.com/api/size-history.svg?theme=dark" width="900" alt="TailRemote リリースバイナリサイズ推移チャート" />
</picture>
</div>

<br />

- **独自の純 C WebRTC エンジン（`TailRTC`）** - 巨大な Google `libwebrtc` を小型の C11 スタック（[`tailrtc/`](tailrtc/README.md)）で置き換え、ハードウェア HEVC/H.264（`VideoToolbox`、NVENC、AMF、QuickSync、VA-API）、Opus 音声（macOS は Apple `AudioToolbox`、Windows・Linux は内蔵 `TailOpus`）、輻輳制御、データチャネルをサポート。署名済み macOS `.dmg` を **`0.52 MB`** に抑えます。
- **フレームワーク非依存のネイティブホスト** - OS API に直接記述：macOS は純 AppKit + `Network.framework`、Windows は純 Win32/Direct2D + Winsock2（`0.49 MB` インストーラー）、Omarchy（`Arch Linux · Hyprland`、`~293 KB` `.pkg.tar.zst` パッケージ）は純 C11 ネイティブ Wayland Hub UI、PipeWire 音声、Wayland 入力・クリップボード、自動ディスプレイ復帰＆スリープ抑止、Wake-on-LAN を実装。WebView・FFmpeg・外部 DLL は一切不要です。
- **デスクトップとタッチの両方に最適化** - macOS・Windows ではフレームレスな独立アプリウィンドウ、Omarchy ではネイティブ Wayland Hub UI で動作。スマートフォン・タブレットでは滑らかなローカルカーソル、片手でホールド＆スライドドラッグできるフローティングタッチ操作、OS 連動修飾キー（`⌘ ⌃ ⌥ ⇧` / `Ctrl Win Alt`）、**`最高画質`** / **`省データ`** ストリームモード、3 ゾーンのドラッグ＆ドロップ転送（**ダウンロード**、**デスクトップ**、**クリップボード**）を提供します。
- **仮想ディスプレイとリモートロック解除** - ヘッドレス Mac でネイティブ HiDPI Retina 仮想ディスプレイを生成し、Windows では SHA-256 検証付きでオープンソース VDD を 1 クリック導入、Omarchy では Hyprland ヘッドレス仮想ディスプレイ（`--headless`）に対応。ロック画面・UAC 入力はローカル専用の極小 `SMAppService` LaunchDaemon / Windows サービスで安全に処理します。

### `TailRTC` vs. Google `libwebrtc` ベンチマーク

Apple M3 Pro（`macOS 27.2`, `swift test -c release`, commit `55cca6c`）にて、高エントロピーのデスクトップ負荷（`1440p120 HEVC`、`4K60 HEVC`、劣化回線 `1440p60`）で計測した結果（詳細は [tailrtc/README.md](tailrtc/README.md)）：

<details>
<summary>TailRTC vs. libwebrtc ベンチマーク詳細数値を見る</summary>

| ワークロード (Apple M3 Pro, Release) | TailRTC | Google libwebrtc | 差分 |
| --- | ---: | ---: | ---: |
| 1440p120 HEVC · 定常 p99 (120.3 fps, ドロップ 0 vs 20) | **11.7 ms** | 87.3 ms | **-87%** |
| 1440p120 HEVC · 全区間 p99 (351/351 vs 341/361 デコード) | **33.4 ms** | 159.8 ms | **-79%** |
| 4K60 HEVC · 全区間 p99 (60.0 fps, ドロップ 0 vs 11) | **23.9 ms** | 151.2 ms | **-84%** |
| 1440p60 帯域変動 20→4→15 Mbps · p95 (ドロップ 139 vs 2,930) | **126 ms** | 1,723 ms | **-92%** |
| 1440p60 H.264 クリーン LAN (ドロップ 0) | **60.0 fps** | 0.5 fps | **120×** |
| 1440p60 · 3% パケットロス + 80 ms RTT (キュードロップ 0) | **39.6 fps** | 4.8 fps | **8.2×** |
| 79.8 KiB DataChannel 順序保証配送 (SCTP) | **26.9 ms** | 30.3 ms | **-11%** |
| バイナリサイズ (署名済み `.dmg` vs `WebRTC.framework`) | **0.49 MB** | 12.1 MiB | **-96%** |

</details>

### `TailHTTP` ベンチマーク（macOS・Windows・Linux）

3 OS すべてで外部 HTTP ライブラリ（macOS: `FlyingFox 0.27.1`、Windows: `cpp-httplib 0.20.1`、Linux: `GNU libmicrohttpd 1.0.11`）を独自 RFC 9112 HTTP/1.1 サーバー（`TailHTTP`、外部依存ゼロ）に置き換えています：

<details>
<summary>TailHTTP ループバックベンチマーク詳細数値を見る</summary>

| プラットフォーム & 比較対象 | 指標 | TailHTTP | 比較対象 | 差分 |
| --- | --- | ---: | ---: | ---: |
| **macOS** (M3 Pro, vs. FlyingFox 0.27.1) | 256 MiB ダウンロード | **1,901 MiB/s** | 1,163 MiB/s | **1.63×** |
| **macOS** | 256 MiB アップロード | **1,025 MiB/s** | 528 MiB/s | **1.94×** |
| **macOS** | 64 MiB チャンクアップロード | **513 MiB/s** | 121 MiB/s | **4.25×** |
| **macOS** | 256 MiB ピーク RAM | **8.3 MiB** | 267.8 MiB | **-97%** |
| **Windows** (i9-14900K, vs. cpp-httplib 0.20.1) | 256 MiB ダウンロード | **715 MiB/s** | 388 MiB/s | **1.84×** |
| **Windows** | 256 MiB アップロード | **697 MiB/s** | 568 MiB/s | **1.23×** |
| **Windows** | 並行 API + 256 MiB | **10.2k req/s** | 1.57k req/s | **6.46×** |
| **Windows** | 256 MiB ピーク RAM | **30.8 MiB** | 283.4 MiB | **-89%** |
| **Linux** (Ryzen 5 4600H, vs. libmicrohttpd 1.0.11) | 256 MiB ダウンロード | **3,750 MiB/s** | 3,281 MiB/s | **+14%** |
| **Linux** | 32 クライアント Keep-Alive | **325.6k req/s** | 277.7k req/s | **+17%** |
| **Linux** | 256 MiB ピーク RAM | **2.62 MiB** | 6.14 MiB | **-57%** |
| **Linux** | ストリップ済みバイナリ | **26.4 KiB** | 260.2 KiB | **-90%** |

</details>

<br />

## CLI・MCP サーバー（Claude Desktop / Antigravity 対応）

macOS・Windows・Omarchy のすべてで `tailremote` CLI を同梱しているほか、**外部依存ゼロの MCP サーバー（[`mcp/tailremote-mcp.mjs`](mcp/tailremote-mcp.mjs)）** により Claude Desktop や Antigravity から自然言語でホストの起動・URL 取得・仮想ディスプレイ操作・ダイレクト接続切替・Wake-on-LAN が行えます（設定手順は **[mcp/README.md](mcp/README.md)** を参照）。

```json
{
  "mcpServers": {
    "tailremote": {
      "command": "node",
      "args": ["<リポジトリのパス>/mcp/tailremote-mcp.mjs"]
    }
  }
}
```

CLI コマンド例（詳細は [SKILL.md](SKILL.md)）：

```sh
tailremote start                                           # ホストをサイレント起動して URL を表示 (Omarchy: tailremote up)
tailremote status                                          # URL・ディスプレイ・権限・セッション・ピア一覧を表示
tailremote wake <peer|mac>                                 # LAN または Tailnet リレー経由でスリープ中のピアを起動 (macOS / Windows)
tailremote display add --width 1920 --height 1080 --hidpi  # 2x HiDPI 仮想ディスプレイを作成 (macOS)
tailremote stop                                            # ホストを停止 (Omarchy: systemctl --user stop tailremote-host.service)
```

<details>
<summary><b>ソースからのビルドと開発</b></summary>

<br />

```sh
# macOS (Swift 5.10+ / Xcode Command Line Tools)
./macos/install.sh
open ~/Applications/TailRemote.app

# Windows (CMake 3.24+ / Visual Studio 2022 Build Tools)
.\windows\build.ps1 -Architecture x64

# Omarchy / Arch Linux (CMake + Ninja + Wayland + PipeWire)
./tailrtc/scripts/build_mbedtls_min.sh
cmake -S linux -B linux/build -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build linux/build
```

Apple 公証（`macos/release.sh`）、ベンチマーク、E2E テスト手順は **[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)** を参照してください。

</details>

---

<div align="center">

<sub>
<a href="LICENSE">AGPL-3.0</a> ライセンス · <a href="SECURITY.md">セキュリティ</a> · <a href="THIRD_PARTY_LICENSES.md">サードパーティライセンス</a><br />
Original project by <a href="https://lewiso.com/about">Lewis Orton</a> · 日本語化フォーク: tailremoteJPN
</sub>

</div>
