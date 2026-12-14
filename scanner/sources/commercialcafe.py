"""CommercialCafe source.

Renders neighborhood retail-for-lease pages in the shared browser session
(plain HTTP is Cloudflare-blocked) and parses the listing cards.
"""
from __future__ import annotations

import re

from bs4 import BeautifulSoup

from ..models import Listing, parse_rate_psf, parse_sqft

PAGES = {
    "wynwood": "https://www.commercialcafe.com/retail/us/fl/wynwood",
    # Edgewater (Miami) coverage comes via Crexi; CommercialCafe's /fl/edgewater
    # is the city of Edgewater, FL — not the Miami neighborhood.
}


def fetch(ctx, config: dict) -> list[Listing]:
    listings: list[Listing] = []
    for hood, url in PAGES.items():
        page = ctx.new_page()
        page.goto(url, wait_until="domcontentloaded", timeout=60000)
        page.wait_for_timeout(6000)
        title = page.title().lower()
        html = page.content()
        page.close()
        if "just a moment" in title or len(html) < 20000:
            raise RuntimeError(f"commercialcafe blocked on {url}")
        listings.extend(parse_page(html))
    return listings


def parse_page(html: str) -> list[Listing]:
    soup = BeautifulSoup(html, "html.parser")
    out = []
    for card in soup.select("div.item-information"):
        name_el = card.select_one("h4.building-name a")
        addr_el = card.select_one("span.building-address")
        if not name_el:
            continue
        url = name_el.get("href", "")
        title = name_el.get_text(strip=True)
        address = ""
        if addr_el:
            address = re.sub(r"\s*\n\s*", " ", addr_el.get("title") or addr_el.get_text(" ", strip=True)).strip()

        space_type = ""
        price_text = ""
        sqft_text = ""
        for kv in card.select("div.key-value"):
            label = (kv.find("b").get_text(" ", strip=True) if kv.find("b") else "").lower()
            value = kv.get_text(" ", strip=True)
            if "space type" in label:
                li = kv.find("li")
                space_type = li.get_text(strip=True) if li else ""
            elif "for lease" in label:
                li = kv.find("li")
                price_text = li.get_text(strip=True) if li else ""
            if "sf" in value.lower() and ("space" in label or "available" in value.lower()):
                sqft_text = value

        if space_type and "retail" not in space_type.lower() and "restaurant" not in space_type.lower():
            continue

        contact = card.select_one("button[data-id]")
        source_id = contact.get("data-id") if contact else re.sub(r"\W+", "-", title).lower()

        sqft_min, sqft_max = parse_sqft(sqft_text)
        out.append(
            Listing(
                source="commercialcafe",
                source_id=str(source_id),
                title=title,
                address=address,
                sqft_min=sqft_min,
                sqft_max=sqft_max,
                rate_psf_yr=parse_rate_psf(price_text),
                rate_text=price_text,
                property_type=space_type or "Retail",
                url=url,
            )
        )
    return out
