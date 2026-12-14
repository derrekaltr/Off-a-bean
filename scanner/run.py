"""Orchestrator: fetch -> filter -> diff -> advise -> notify -> render.

Run:  python -m scanner.run            (normal scheduled run)
      python -m scanner.run --dry-run  (no texts sent)
"""
from __future__ import annotations

import sys
import time
import traceback
from pathlib import Path

from . import dashboard
from .advice import Advisor
from .browser import browser_context
from .config import load_config, resolve_path
from .filters import apply_filters
from .notify import imessage
from .sources import commercialcafe, crexi
from .store import Store

SOURCES = {"crexi": crexi, "commercialcafe": commercialcafe}


def main(argv: list[str] | None = None) -> int:
    argv = argv if argv is not None else sys.argv[1:]
    dry_run = "--dry-run" in argv
    config = load_config()
    store = Store(resolve_path(config, "db"))
    started = time.time()
    baseline = store.is_empty()

    # 1. Fetch from every enabled source through one browser session.
    fetched: list = []
    errors: list[str] = []
    enabled = [name for name, on in (config.get("sources") or {}).items()
               if on and name in SOURCES]
    with browser_context() as ctx:
        for name in enabled:
            try:
                batch = SOURCES[name].fetch(ctx, config)
                print(f"[{name}] fetched {len(batch)} listings")
                fetched.extend(batch)
            except Exception as e:
                errors.append(f"{name}: {e}")
                print(f"[{name}] FAILED: {e}", file=sys.stderr)
                traceback.print_exc()

    # 2. Filter to neighborhoods + size.
    matched = apply_filters(fetched, config)
    print(f"matched {len(matched)}/{len(fetched)} after filters")

    # 3. Diff against the store.
    new_listings = []
    seen = set()
    for lst in matched:
        if lst.dedupe_key in seen:
            continue  # same address from two sources in one run
        seen.add(lst.dedupe_key)
        if store.upsert(lst):
            new_listings.append(lst)
    store.mark_stale(seen)
    store.commit()
    print(f"{len(new_listings)} new listing(s)")

    # 4. Advisor's take (cached; regenerated only when the price changes).
    advisor = Advisor(config)
    stats = store.market_stats()
    advice_by_key = {}
    for lst in matched:
        cached = store.get_advice(lst.dedupe_key, lst.rate_psf_yr)
        if cached is None:
            cached = advisor.advise(lst, stats)
            store.save_advice(lst.dedupe_key, cached, lst.rate_psf_yr)
            store.commit()
        advice_by_key[lst.dedupe_key] = cached

    # 5. Notify.
    notify_cfg = config.get("notify") or {}
    threshold = notify_cfg.get("batch_threshold", 3)
    dash_link = (notify_cfg.get("dashboard_url") or "").strip() \
        or str(resolve_path(config, "dashboard"))
    if not dry_run and new_listings:
        if baseline:
            msg = (f"☕ Off a Bean scanner is live! Tracking {len(matched)} current "
                   f"retail listings in Wynwood/Edgewater (1,500–3,000 sqft). "
                   f"You'll get a text whenever something new hits the market. "
                   f"Dashboard: {dash_link}")
            errors += imessage.send_all(config, msg)
        elif len(new_listings) <= threshold:
            for lst in new_listings:
                msg = imessage.format_listing_message(
                    lst, advice_by_key.get(lst.dedupe_key))
                errors += imessage.send_all(config, msg)
        else:
            lines = [f"☕ {len(new_listings)} new listings for Off a Bean:"]
            for lst in new_listings:
                lines.append(f"• {lst.address or lst.title} — {lst.sqft_display}, "
                             f"{lst.price_display}")
            lines.append(f"Dashboard: {dash_link}")
            errors += imessage.send_all(config, "\n".join(lines))

    # 6. Render dashboard (+ publish to GitHub Pages when enabled).
    out = dashboard.render(store, resolve_path(config, "dashboard"))
    print(f"dashboard -> {out}")
    if (config.get("publish") or {}).get("enabled"):
        import subprocess
        pub = subprocess.run(
            ["bash", str(Path(config["_root"]) / "scripts" / "publish_dashboard.sh")],
            capture_output=True, text=True, timeout=120,
        )
        if pub.returncode != 0:
            errors.append(f"publish: {(pub.stderr or pub.stdout).strip()[:200]}")
        else:
            print("published to GitHub Pages")

    # 7. Sync listings into the HQ web panel.
    try:
        from . import hq_sync
        print(hq_sync.push(store, config))
    except Exception as e:
        errors.append(f"hq sync: {e}")

    store.record_run(started, len(fetched), len(matched), len(new_listings),
                     "; ".join(errors))
    store.commit()
    if errors:
        print("warnings:", "; ".join(errors), file=sys.stderr)
    # Exit non-zero only when every source failed (nothing fetched at all).
    return 1 if (enabled and not fetched) else 0


if __name__ == "__main__":
    sys.exit(main())
