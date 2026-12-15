#!/usr/bin/env bash
# Lightweight Waybar custom module for TailRemote (Omarchy / Hyprland).
# Waybar config snippet:
#   "custom/tailremote": {
#     "exec": "/usr/share/tailremote/waybar-tailremote.sh",
#     "return-type": "json",
#     "interval": 5,
#     "tooltip": true
#   }

set -euo pipefail

API_URL="${TAILREMOTE_API_URL:-http://127.0.0.1:7443/api/status}"
IS_JA=0
case "${TAILREMOTE_LANG:-${LC_ALL:-${LC_MESSAGES:-${LANG:-}}}}" in
    ja|ja_*|ja-*) IS_JA=1 ;;
esac

json_escape() {
    local s="$1"
    s="${s//\\/\\\\}"
    s="${s//\"/\\\"}"
    s="${s//$'\n'/\\n}"
    s="${s//$'\r'/}"
    s="${s//$'\t'/\\t}"
    printf '%s' "$s"
}

if ! payload="$(curl -fsS --max-time 1 "$API_URL" 2>/dev/null)"; then
    offline_tip="TailRemote offline"
    (( IS_JA )) && offline_tip="TailRemote オフライン"
    printf '{"text":"","tooltip":"%s","class":"offline","alt":"offline"}\n' "$offline_tip"
    exit 0
fi

connections=0
url=""
name=""

if command -v jq >/dev/null 2>&1; then
    connections="$(printf '%s' "$payload" | jq -r '.connections // 0' 2>/dev/null || echo 0)"
    url="$(printf '%s' "$payload" | jq -r '.url // ""' 2>/dev/null || true)"
    name="$(printf '%s' "$payload" | jq -r '.name // ""' 2>/dev/null || true)"
else
    connections="$(printf '%s' "$payload" | sed -n 's/.*"connections"[[:space:]]*:[[:space:]]*\([0-9][0-9]*\).*/\1/p' | head -n1)"
    connections="${connections:-0}"
    url="$(printf '%s' "$payload" | sed -n 's/.*"url"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -n1)"
    name="$(printf '%s' "$payload" | sed -n 's/.*"name"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -n1)"
fi

if ! [[ "$connections" =~ ^[0-9]+$ ]]; then
    connections=0
fi

header="TailRemote"
if [[ -n "$name" ]]; then
    header="TailRemote (${name})"
fi

if (( connections > 0 )); then
    text="󰢹 ${connections}"
    if (( IS_JA )); then
        tooltip="${header} — ${connections} 件のビューアーが接続中"
    else
        tooltip="${header} — ${connections} active viewer(s)"
    fi
    cls="connected"
else
    text="󰢹"
    if (( IS_JA )); then
        tooltip="${header} — 準備完了"
    else
        tooltip="${header} — ready"
    fi
    cls="idle"
fi

if [[ -n "$url" ]]; then
    tooltip="${tooltip}"$'\n'"${url}"
fi

printf '{"text":"%s","tooltip":"%s","class":"%s","alt":"%s"}\n' \
    "$(json_escape "$text")" \
    "$(json_escape "$tooltip")" \
    "$cls" \
    "$cls"
