#!/bin/bash
# Publish dashboard/index.html to the repo's gh-pages branch (GitHub Pages).
# Stateless: builds a fresh single-commit branch and force-pushes it.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
REMOTE="$(git -C "$ROOT" remote get-url origin)"

[ -f "$ROOT/dashboard/index.html" ] || { echo "no dashboard to publish"; exit 1; }

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
cp "$ROOT/dashboard/index.html" "$TMP/index.html"
touch "$TMP/.nojekyll"
cd "$TMP"
git init -q -b gh-pages
git add -A
git -c user.name="Off a Bean Scanner" -c user.email="scanner@offabean.local" \
    commit -q -m "Publish dashboard $(date '+%Y-%m-%d %H:%M')"
git push -q -f "$REMOTE" gh-pages
echo "published dashboard to gh-pages"
