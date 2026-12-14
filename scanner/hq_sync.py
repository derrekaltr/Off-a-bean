"""Push active listings (with advice) to the HQ web panel's sync API."""
from __future__ import annotations

import json
import os
import urllib.request


def push(store, config: dict) -> str:
    hq = config.get("hq") or {}
    url = (hq.get("url") or "").rstrip("/")
    token = os.environ.get("HQ_SYNC_TOKEN", "")
    if not hq.get("enabled") or not url:
        return "hq sync disabled"
    if not token:
        return "hq sync skipped: HQ_SYNC_TOKEN not set in .env"

    payload = []
    for row in store.active_listings():
        lst = store.listing_from_row(row)
        advice = json.loads(row["advice_json"]) if row["advice_json"] else None
        payload.append({
            "dedupe_key": row["dedupe_key"],
            "source": lst.source,
            "title": lst.title,
            "address": lst.address,
            "neighborhood": lst.neighborhood,
            "street": lst.street,
            "sqft_min": lst.sqft_min,
            "sqft_max": lst.sqft_max,
            "rate_psf_yr": lst.rate_psf_yr,
            "price_display": lst.price_display,
            "sqft_display": lst.sqft_display,
            "monthly": lst.monthly_estimate(),
            "url": lst.url,
            "photo_url": lst.photo_url,
            "advice": advice,
            "first_seen": row["first_seen"],
            "last_seen": row["last_seen"],
        })

    req = urllib.request.Request(
        f"{url}/api/sync/listings",
        data=json.dumps({"listings": payload}).encode(),
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {token}",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        body = json.loads(resp.read().decode())
        return f"hq sync ok: {body.get('count')} listings"
