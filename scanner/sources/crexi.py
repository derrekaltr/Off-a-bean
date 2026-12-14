"""Crexi source.

Loads a Crexi search page once (so the browser clears Cloudflare and holds
valid cookies), then replays the frontend's own JSON API
(POST api.crexi.com/universal-search/v2/search) from inside the page with a
bounding box covering Wynwood + Edgewater, paginating politely.
Type filtering (Retail/Restaurant) happens client-side.
"""
from __future__ import annotations

import json

from ..models import Listing

SEED_URL = "https://www.crexi.com/lease/properties/FL/Miami"
API_URL = "https://api.crexi.com/universal-search/v2/search"
PAGE_SIZE = 60
MAX_PAGES = 6  # safety cap

# Union bbox over the Wynwood + Edgewater config boxes, with a hair of margin.
def _union_bbox(neighborhoods: dict) -> dict:
    boxes = [cfg["bbox"] for cfg in neighborhoods.values() if cfg.get("bbox")]
    return {
        "latitudeMin": min(b["south"] for b in boxes) - 0.001,
        "latitudeMax": max(b["north"] for b in boxes) + 0.001,
        "longitudeMin": min(b["west"] for b in boxes) - 0.001,
        "longitudeMax": max(b["east"] for b in boxes) + 0.001,
    }

FETCH_JS = """async (args) => {
    const r = await fetch(args.url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(args.body),
        credentials: 'include',
    });
    return {status: r.status, json: r.ok ? await r.json() : null};
}"""


def fetch(ctx, config: dict) -> list[Listing]:
    page = ctx.new_page()
    page.goto(SEED_URL, wait_until="domcontentloaded", timeout=60000)
    page.wait_for_timeout(8000)  # let the Cloudflare check + app boot settle

    bbox = _union_bbox(config["neighborhoods"])
    listings: list[Listing] = []
    offset, total = 0, None
    for _ in range(MAX_PAGES):
        body = {
            "excludeFilters": [], "excludeSort": [], "ids": [],
            "boundingBox": bbox,
            "filters": {},
            "from": offset, "searchTypes": ["Lease"], "size": PAGE_SIZE,
            "sorting": {"listingAttributes.dateActivated": "Descending"},
        }
        result = page.evaluate(FETCH_JS, {"url": API_URL, "body": body})
        if result["status"] != 200 or not result["json"]:
            raise RuntimeError(f"crexi API returned HTTP {result['status']}")
        data = result["json"]
        total = data.get("totalCount", 0)
        for item in data.get("items", []):
            lst = parse_item(item)
            if lst:
                listings.append(lst)
        offset += PAGE_SIZE
        if offset >= (total or 0):
            break
        page.wait_for_timeout(1500)  # polite pacing between pages
    page.close()
    return listings


def parse_item(item: dict) -> Listing | None:
    ptype = ((item.get("propertyAttributes") or {}).get("type") or "")
    if not ("Retail" in ptype or "Restaurant" in ptype):
        return None
    if ((item.get("listingAttributes") or {}).get("status") or "Active") != "Active":
        return None

    addr = (item.get("address") or [{}])[0]
    loc = addr.get("location") or {}

    sqft_min = sqft_max = None
    rate_min = rate_max = None
    lease_type = ""
    for ld in item.get("leaseDetails") or []:
        lo = ld.get("rentableSqftMin") or ld.get("rentableSqft")
        hi = ld.get("rentableSqftMax") or ld.get("rentableSqft")
        if lo:
            sqft_min = min(sqft_min, lo) if sqft_min else lo
        if hi:
            sqft_max = max(sqft_max, hi) if sqft_max else hi
        rate = ld.get("leaseRate") or {}
        rlo = rate.get("perSqftAnnualMin") or rate.get("perSqftAnnual")
        rhi = rate.get("perSqftAnnualMax") or rate.get("perSqftAnnual")
        if rlo:
            rate_min = min(rate_min, rlo) if rate_min else rlo
        if rhi:
            rate_max = max(rate_max, rhi) if rate_max else rhi
        lease_type = lease_type or (ld.get("leaseType") or "")

    # Sanity clamp: Miami retail asks ~$15–$300/sqft/yr. Anything outside is
    # bad source data (e.g. a monthly or total figure in the annual field).
    if rate_min and not (10 <= rate_min <= 400):
        rate_min = rate_max = None

    rate_text = ""
    if rate_min and rate_max and rate_min != rate_max:
        rate_text = f"${rate_min:,.0f}–${rate_max:,.0f}/sqft/yr"
    elif rate_min:
        rate_text = f"${rate_min:,.0f}/sqft/yr"

    num_id = str(item.get("id", "")).replace("lease-", "")
    slug = item.get("urlSlug") or ""
    thumbs = ((item.get("gallery") or {}).get("thumbnailUrls")) or []

    return Listing(
        source="crexi",
        source_id=num_id,
        title=item.get("propertyName") or addr.get("streetAddress") or "",
        address=addr.get("fullAddress") or addr.get("streetAddress") or "",
        zip_code=addr.get("zip") or "",
        lat=loc.get("lat"),
        lng=loc.get("lon"),
        sqft_min=sqft_min,
        sqft_max=sqft_max,
        rate_psf_yr=rate_min,
        rate_text=rate_text,
        lease_type=lease_type,
        property_type=ptype,
        url=f"https://www.crexi.com/lease/properties/{num_id}/{slug}",
        photo_url=thumbs[0] if thumbs else "",
        description=item.get("description") or "",
        raw={"crexi_neighborhood": addr.get("neighborhood") or "",
             "dateActivated": ((item.get("listingAttributes") or {}).get("dateActivated"))},
    )
