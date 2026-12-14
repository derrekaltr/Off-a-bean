#!/bin/bash
# One-time setup: venv, dependencies, Playwright Chromium, baseline run.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "==> Creating venv + installing dependencies"
python3 -m venv .venv
.venv/bin/pip install --quiet --upgrade pip
.venv/bin/pip install --quiet playwright requests beautifulsoup4 pyyaml jinja2 anthropic pytest
.venv/bin/python -m playwright install chromium

if [ ! -f .env ]; then
  cat > .env <<'EOF'
# Optional: enables the Claude-powered advisor's take (otherwise a simpler
# heuristic comparison against neighborhood medians is used).
# ANTHROPIC_API_KEY=sk-ant-...
EOF
  echo "==> Wrote .env template (add ANTHROPIC_API_KEY for the full advisor)"
fi

echo "==> Baseline run (records current listings; texts one summary if configured)"
.venv/bin/python -m scanner.run

echo "==> Done. Dashboard: $(pwd)/dashboard/index.html"
echo "    Next: scripts/install-launchd.sh to schedule twice-daily scans."
