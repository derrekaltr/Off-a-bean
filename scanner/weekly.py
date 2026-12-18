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


def research_beans(url: str, token: str) -> list[str]:
    """Kick the weekly bean research agent. Best-effort: a failure here must
    never block the Monday text."""
    req = urllib.request.Request(
        f"{url}/api/beans/research",
        data=b"{}",
        headers={"Authorization": f"Bearer {token}",
                 "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=290) as resp:
            added = json.loads(resp.read().decode()).get("added") or []
            return [str(a) for a in added]
    except Exception as e:  # noqa: BLE001
        print(f"weekly: bean research skipped: {e}", file=sys.stderr)
        return []


def research_design(url: str, token: str) -> list[str]:
    """Kick the weekly interior-design scouting agent. Best-effort: a failure
    here must never block the Monday text."""
    req = urllib.request.Request(
        f"{url}/api/design/research",
        data=b"{}",
        headers={"Authorization": f"Bearer {token}",
                 "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=290) as resp:
            added = json.loads(resp.read().decode()).get("added") or []
            return [str(a) for a in added]
    except Exception as e:  # noqa: BLE001
        print(f"weekly: design research skipped: {e}", file=sys.stderr)
        return []


def fetch_digest(url: str, token: str) -> str:
    """One attempt at the weekly digest. Returns "" on empty or error."""
    req = urllib.request.Request(
        f"{url}/api/advisor/weekly",
        data=b"{}",
        headers={"Authorization": f"Bearer {token}",
                 "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=290) as resp:
            return json.loads(resp.read().decode()).get("text", "").strip()
    except Exception as e:  # noqa: BLE001
        print(f"weekly: digest attempt failed: {e}", file=sys.stderr)
        return ""


def main() -> int:
    config = load_config()
    hq = config.get("hq") or {}
    url = (hq.get("url") or "").rstrip("/")
    token = os.environ.get("HQ_SYNC_TOKEN", "")
    if not url or not token:
        print("weekly: hq.url or HQ_SYNC_TOKEN missing", file=sys.stderr)
        return 1

    beans = research_beans(url, token)
    designs = research_design(url, token)

    # The model occasionally returns an empty digest; retry once. If it is
    # still empty, fall back to a stub so the research lines (and the fact
    # that something is off) still reach the partners instead of silence —
    # that silent exit is exactly what ate the 2026-12-14 Monday text.
    text = fetch_digest(url, token) or fetch_digest(url, token)
    if not text:
        print("weekly: empty digest after retry; sending fallback", file=sys.stderr)
        text = ("Monday check-in: the advisor's digest didn't generate this "
                "week (see HQ › Pulse for the latest numbers).")

    if beans:
        shown = ", ".join(beans[:3])
        more = f" +{len(beans) - 3} more" if len(beans) > 3 else ""
        text += f"\n☕ New bean candidates: {shown}{more} — review in HQ › Beans"

    if designs:
        shown = ", ".join(designs[:3])
        more = f" +{len(designs) - 3} more" if len(designs) > 3 else ""
        text += f"\n🛋 New design ideas: {shown}{more} — review in HQ › Design"

    errors = imessage.send_all(config, text)
    if errors:
        print("weekly: send warnings:", "; ".join(errors), file=sys.stderr)
        return 1
    print(f"weekly: sent ({len(text)} chars)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
