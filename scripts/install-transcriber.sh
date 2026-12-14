#!/bin/bash
# Install the call-transcriber launchd job (polls the HQ every 10 minutes).
# Requires: brew install whisper-cpp ffmpeg, and a ggml model at
# ~/.cache/whisper-models/ggml-small.bin
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
LABEL="com.offabean.transcriber"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"

mkdir -p "$HOME/Library/LaunchAgents" "$ROOT/data"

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
    <string>scanner.transcriber</string>
  </array>
  <key>WorkingDirectory</key><string>$ROOT</string>
  <key>StartInterval</key><integer>600</integer>
  <key>StandardOutPath</key><string>$ROOT/data/transcriber.log</string>
  <key>StandardErrorPath</key><string>$ROOT/data/transcriber.log</string>
</dict>
</plist>
EOF

launchctl unload "$PLIST" 2>/dev/null || true
launchctl load "$PLIST"
echo "==> Installed $LABEL (every 10 min). Log: $ROOT/data/transcriber.log"
