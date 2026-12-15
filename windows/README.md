# Windows ホスト

単一ファイルインストーラー `TailRemote-windows-x64-setup.exe` からインストールします（またはポータブル `.zip` を展開し、サインイン済みのデスクトップセッションで `TailRemote.exe` を実行します）。Tailscale をインストールして tailnet に接続し、HTTPS 証明書を有効にしてください（または LAN / VPN モードへ切り替えてください）。ネイティブ Win32 パネルは Windows 標準ライブラリのみで動作し、トレイメニューからパネルの表示やホストの終了を行えます。別の tailnet デバイスのブラウザから、パネルに表示された HTTPS アドレスへアクセスしてください。

## コマンドラインビルド

PowerShell、CMake 3.24 以降、対象アーキテクチャの Visual Studio 2022 C++ Build Tools、および最新の Windows 10/11 SDK を使用します（IDE 本体は不要です）。ビルドスクリプトは必要な SDK・ヘッダーを検証し、中間ファイルを `LocalAppData/TailRemoteBuild` 配下に生成します。

```powershell
.\windows\build.ps1 -Architecture x64
```

MSYS2、MinGW、FFmpeg は一切不要です。ハードウェアエンコードにはネイティブの Windows Media Foundation を直接使用し（サードパーティ DLL ゼロ）、メディア転送には内蔵の C 言語製 `TailRTC` コアを使用します。

起動時に低遅延ハードウェア HEVC エンコーダーの動作が確認できた場合、ホストは H.264 に加えてハードウェア H.265（HEVC Main Level 5.2）をアドバタイズし、セッション開始時に要求または優先されたコーデックを選択します。キャプチャアダプター上のエンコーダーを検証し、フレーム期限に間に合わない場合は他アダプターもテストします。ハードウェア HEVC が利用できない場合は H.264（最終手段としてソフトウェア Media Foundation）にフォールバックします。ブラウザは内蔵の `TailOpus`（RFC 6716 CELT エンコーダー）経由で WASAPI ループバック音声を受信できます。エンコーダーの利用可否は GPU ドライバーとインストール済みのメディアコンポーネントに依存します（Windows N エディションでは Media Feature Pack が必要です）。メインのキャプチャ経路には Desktop Duplication を使用し、オプションのフォールバックとして Windows 10 バージョン 1903 以降で利用可能な Windows Graphics Capture 相互運用を使用します。「ディスプレイ」メニューでは物理モニターの対応解像度を選択したり、ビューアー側のピクセル解像度に合わせたりできます（Windows の現在の DPI スケーリングは維持されます）。「元に戻す」で元の解像度に戻り、最後のビューアーが切断されると 3 秒の猶予後に一時的な解像度変更が自動復元されます。仮想ディスプレイは、オープンソースの Windows Virtual Display Driver をワンクリックのガイド付き導入（Cloudflare R2 ミラーと SHA-256 検証付き）でサポートしています。

## テスト

ビルド時に `-UnitTests`（または `-Tests`）を指定すると Windows 向け CTest 単体テストスイートがビルドされます。ビルドディレクトリから `ctest` を実行してください：

```powershell
.\windows\build.ps1 -Architecture x64 -UnitTests
ctest --test-dir "$env:LOCALAPPDATA\TailRemoteBuild\build-x64" -C Release --output-on-failure
```

`-HttpTests` を指定すると、`tests/windows/test_http_contract.py` 向けの生 TCP HTTP 契約テスト用バイナリ `tailremote-http-test.exe` がビルドされます。

インタラクティブな Windows セッション上でネイティブ Win32 パネルの UI スモークテストを実行するには、`tests/gui/windows_ui_smoke.ps1` を実行してください。
