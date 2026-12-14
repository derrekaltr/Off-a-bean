"""Monday-morning advisor text: ask the HQ for the weekly digest and send
it to the partner group chat.

Run: python -m scanner.weekly   (launchd runs it Mondays 8:30 AM)
"""
from __future__ import annotations

import json
import os
import sys
import urllib.request

from .config import load_config
from .notify import imessage


def main() -> int:
    config = load_config()
    hq = config.get("hq") or {}
    url = (hq.get("url") or "").rstrip("/")
    token = os.environ.get("HQ_SYNC_TOKEN", "")
    if not url or not token:
        print("weekly: hq.url or HQ_SYNC_TOKEN missing", file=sys.stderr)
        return 1

    req = urllib.request.Request(
        f"{url}/api/advisor/weekly",
        data=b"{}",
        headers={"Authorization": f"Bearer {token}",
                 "Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=290) as resp:
        text = json.loads(resp.read().decode()).get("text", "").strip()
    if not text:
        print("weekly: empty digest", file=sys.stderr)
        return 1

    errors = imessage.send_all(config, text)
    if errors:
        print("weekly: send warnings:", "; ".join(errors), file=sys.stderr)
        return 1
    print(f"weekly: sent ({len(text)} chars)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
