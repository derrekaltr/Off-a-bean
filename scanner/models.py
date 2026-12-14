"""Core data model for a commercial listing."""
from __future__ import annotations

import re
from dataclasses import dataclass, field


@dataclass
class Listing:
    source: str                     # "crexi", "commercialcafe", ...
    source_id: str                  # stable ID within the source
    title: str = ""
    address: str = ""               # street address, as published
    city: str = "Miami"
    zip_code: str = ""
    lat: float | None = None
    lng: float | None = None
    sqft_min: float | None = None
    sqft_max: float | None = None
    # Asking rate in $/sqft/year when published (CRE convention), else None.
    rate_psf_yr: float | None = None
    rate_text: str = ""             # raw price text as published
    lease_type: str = ""            # NNN, Gross, Modified Gross, "" if unknown
    property_type: str = ""         # Retail, Restaurant, ...
    url: str = ""
    photo_url: str = ""
    description: str = ""
    neighborhood: str = ""          # filled by filters: "wynwood" / "edgewater"
    street: str = ""                # street segment key (config: streets)
    raw: dict = field(default_factory=dict)

    @property
    def dedupe_key(self) -> str:
        """Cross-source key: normalized street address (falls back to source id)."""
        addr = normalize_address(self.address)
        if addr:
            return f"addr:{addr}"
        return f"{self.source}:{self.source_id}"

    @property
    def sqft_display(self) -> str:
        if self.sqft_min and self.sqft_max and self.sqft_min != self.sqft_max:
            return f"{self.sqft_min:,.0f}–{self.sqft_max:,.0f} sqft"
        if self.sqft_min:
            return f"{self.sqft_min:,.0f} sqft"
        return "size unlisted"

    @property
    def price_display(self) -> str:
        if self.rate_psf_yr:
            s = f"${self.rate_psf_yr:,.0f}/sqft/yr"
            if self.lease_type:
                s += f" {self.lease_type}"
            return s
        return self.rate_text or "price on request"

    def monthly_estimate(self, sqft: float | None = None) -> float | None:
        """Estimated monthly rent at the published rate (base rent only)."""
        if not self.rate_psf_yr:
            return None
        size = sqft or self.sqft_min or self.sqft_max
        if not size:
            return None
        return self.rate_psf_yr * size / 12.0


_ADDR_ABBREV = {
    "street": "st", "avenue": "ave", "boulevard": "blvd", "drive": "dr",
    "road": "rd", "terrace": "ter", "place": "pl", "court": "ct",
    "northwest": "nw", "northeast": "ne", "southwest": "sw", "southeast": "se",
    "north": "n", "south": "s", "east": "e", "west": "w",
}


def normalize_address(address: str) -> str:
    """Normalize a street address for cross-source deduplication.

    "2632 North Miami Avenue, Miami, FL 33127" -> "2632 n miami ave"
    Only the street line is kept (city/state/zip stripped).
    """
    if not address:
        return ""
    line = address.split(",")[0].strip().lower()
    line = re.sub(r"[^\w\s]", "", line)
    words = [(_ADDR_ABBREV.get(w, w)) for w in line.split()]
    # Drop unit designators and anything after them.
    out = []
    for w in words:
        if w in ("unit", "ste", "suite", "apt", "#"):
            break
        out.append(w)
    return " ".join(out)


def parse_sqft(text: str) -> tuple[float | None, float | None]:
    """Parse "1,500 - 3,200 SF" / "2,000 SF" into (min, max)."""
    if not text:
        return None, None
    nums = [float(n.replace(",", "")) for n in re.findall(r"[\d,]+(?:\.\d+)?", text)]
    nums = [n for n in nums if n >= 50]  # ignore stray small numbers
    if not nums:
        return None, None
    if len(nums) == 1:
        return nums[0], nums[0]
    return min(nums), max(nums)


def parse_rate_psf(text: str) -> float | None:
    """Parse "$65.00 /SF/YR" or "$5.50 SF/MO" into $/sqft/year."""
    if not text:
        return None
    m = re.search(r"\$\s*([\d,]+(?:\.\d+)?)", text)
    if not m:
        return None
    val = float(m.group(1).replace(",", ""))
    if re.search(r"mo(nth)?\b", text, re.I):
        val *= 12
    # Heuristic: an annual retail rate in Miami is >= $20; a monthly-psf rate is < 20.
    elif val < 20:
        val *= 12
    return val
