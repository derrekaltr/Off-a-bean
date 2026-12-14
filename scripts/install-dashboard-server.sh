#!/bin/bash
# Serve dashboard/ on port 8737 (launchd, always on) so phones on the
# Tailscale network can open it: http://<this-mac>.tail0fbf25.ts.net:8737
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
LABEL="com.offabean.dashboard"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
PORT="${1:-8737}"

mkdir -p "$HOME/Library/LaunchAgents" "$ROOT/dashboard" "$ROOT/data"

cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array>
    <string>$ROOT/.venv/bin/python</string>
    <string>-m</string>
    <string>http.server</string>
    <string>$PORT</string>
    <string>--directory</string>
    <string>$ROOT/dashboard</string>
    <string>--bind</string>
    <string>0.0.0.0</string>
  </array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>$ROOT/data/dashboard-server.log</string>
  <key>StandardErrorPath</key><string>$ROOT/data/dashboard-server.log</string>
</dict>
</plist>
EOF

launchctl unload "$PLIST" 2>/dev/null || true
launchctl load "$PLIST"
echo "==> Dashboard server on port $PORT (serves $ROOT/dashboard)"
echo "    On this Mac:   http://localhost:$PORT"
echo "    From phones:   http://$(hostname -s | tr '[:upper:]' '[:lower:]').tail0fbf25.ts.net:$PORT (Tailscale)"
