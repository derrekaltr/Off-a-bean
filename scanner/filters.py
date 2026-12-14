"""Neighborhood + size matching against the configured criteria."""
from __future__ import annotations

from .models import Listing


def match_neighborhood(listing: Listing, neighborhoods: dict) -> str | None:
    """Return the neighborhood key a listing falls in, or None.

    Priority: lat/lng bounding box > zip code > keyword in address/title.
    """
    for key, cfg in neighborhoods.items():
        bbox = cfg.get("bbox")
        if bbox and listing.lat is not None and listing.lng is not None:
            if (bbox["south"] <= listing.lat <= bbox["north"]
                    and bbox["west"] <= listing.lng <= bbox["east"]):
                return key
    blob = f"{listing.address} {listing.title} {listing.description}".lower()
    for key, cfg in neighborhoods.items():
        if listing.zip_code and listing.zip_code in cfg.get("zips", []):
            # Zip alone is coarse (33137 spans beyond Edgewater) — accept it,
            # bbox above already handled precise cases.
            return key
        if any(kw in blob for kw in cfg.get("keywords", [])):
            return key
    return None


def match_size(listing: Listing, criteria: dict) -> bool:
    lo, hi = criteria["sqft_min"], criteria["sqft_max"]
    if listing.sqft_min is None and listing.sqft_max is None:
        return bool(criteria.get("keep_unsized", True))
    smin = listing.sqft_min or listing.sqft_max
    smax = listing.sqft_max or listing.sqft_min
    # Overlap test: the listing's available range intersects [lo, hi].
    return smin <= hi and smax >= lo


def match_street(listing: Listing, streets: dict) -> str | None:
    """Assign a listing to a street segment by address pattern, then bbox."""
    addr = listing.address.lower()
    for key, cfg in streets.items():
        if any(p in addr for p in cfg.get("patterns", [])):
            return key
    for key, cfg in streets.items():
        bbox = cfg.get("bbox")
        if bbox and listing.lat is not None and listing.lng is not None:
            if (bbox["south"] <= listing.lat <= bbox["north"]
                    and bbox["west"] <= listing.lng <= bbox["east"]):
                return key
    return None


def apply_filters(listings: list[Listing], config: dict) -> list[Listing]:
    out = []
    for lst in listings:
        hood = match_neighborhood(lst, config["neighborhoods"])
        if not hood:
            continue
        if not match_size(lst, config["criteria"]):
            continue
        lst.neighborhood = hood
        lst.street = match_street(lst, config.get("streets") or {}) or ""
        out.append(lst)
    return out
