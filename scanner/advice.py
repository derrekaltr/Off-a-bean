"""Advisor's take on each listing: realistic offer, market comparison, verdict.

Uses the Claude API (official `anthropic` SDK). Credentials resolve from
ANTHROPIC_API_KEY or an `ant auth login` profile automatically; when neither
is available we fall back to a deterministic note based on neighborhood
median asking rates computed from our own corpus.
"""
from __future__ import annotations

import json

from .models import Listing

SYSTEM = (
    "You are a sharp Miami commercial real estate advisor helping a client who "
    "is opening a mid-size coffee shop (1,500-3,000 sqft, counter + full seating, "
    "light food program) in Wynwood or Edgewater. You know these submarkets: "
    "Wynwood retail currently asks roughly $60-100+/sqft/yr NNN on prime walking "
    "streets, less off-core; Edgewater runs somewhat lower. Landlords in hot "
    "Miami corridors typically negotiate 5-15% off asking, more for longer terms, "
    "good covenants, or spaces sitting vacant. Remember NNN adds ~$10-20/sqft/yr "
    "in passthroughs on top of base rent; gross/modified-gross quotes already "
    "include some of that. A viable coffee shop usually needs occupancy cost "
    "under ~10-15% of projected revenue. Be direct and concrete, never fluffy. "
    "This is informal guidance, not a formal appraisal."
)

VERDICTS = ["good deal", "fair", "overpriced", "unpriced"]


def _schema() -> dict:
    return {
        "type": "json_schema",
        "schema": {
            "type": "object",
            "properties": {
                "verdict": {"type": "string", "enum": VERDICTS},
                "offer_range": {
                    "type": "string",
                    "description": "Realistic offer, e.g. '$70-75/sqft/yr NNN' or"
                                   " 'underwrite at $55-65/sqft/yr' when unpriced",
                },
                "note": {
                    "type": "string",
                    "description": "2-3 sentence advisor's take: how the ask compares"
                                   " to the submarket, negotiation angle, red flags",
                },
            },
            "required": ["verdict", "offer_range", "note"],
            "additionalProperties": False,
        },
    }


def _listing_brief(listing: Listing, stats: dict) -> str:
    hood = listing.neighborhood or "unknown"
    hood_stats = stats.get(hood)
    stats_line = "no local comps in our dataset yet"
    if hood_stats:
        stats_line = (
            f"{hood_stats['count']} active priced comps in {hood}: "
            f"median ${hood_stats['median']:.0f}/sqft/yr, "
            f"25th-75th pct ${hood_stats['p25']:.0f}-${hood_stats['p75']:.0f}"
        )
    monthly = listing.monthly_estimate()
    return (
        f"Listing: {listing.title}\n"
        f"Address: {listing.address} (neighborhood: {hood})\n"
        f"Type: {listing.property_type}\n"
        f"Size: {listing.sqft_display}\n"
        f"Asking: {listing.price_display}"
        + (f" (≈${monthly:,.0f}/mo base at min size)" if monthly else "") + "\n"
        f"Lease type: {listing.lease_type or 'not stated'}\n"
        f"Description: {(listing.description or '')[:400]}\n"
        f"Market stats from our scan: {stats_line}\n\n"
        "Give your take for the coffee-shop client."
    )


class Advisor:
    def __init__(self, config: dict):
        acfg = config.get("advisor") or {}
        self.enabled = acfg.get("enabled", True)
        self.model = acfg.get("model", "claude-opus-5-5")
        self._client = None
        self._unavailable = False

    def _get_client(self):
        if self._client is None and not self._unavailable:
            try:
                import anthropic
                self._client = anthropic.Anthropic()
            except Exception:
                self._unavailable = True
        return self._client

    def advise(self, listing: Listing, stats: dict) -> dict:
        if not self.enabled:
            return _fallback(listing, stats)
        client = self._get_client()
        if client is None:
            return _fallback(listing, stats)
        try:
            resp = client.beta.messages.create(
                model=self.model,
                max_tokens=2048,
                system=SYSTEM,
                output_config={"format": _schema(), "effort": "low"},
                # Server-side refusal fallback (recommended default for Opus 5.5).
                betas=["server-side-fallback-2026-07-01"],
                fallbacks="default",
                messages=[{"role": "user", "content": _listing_brief(listing, stats)}],
            )
            if resp.stop_reason == "refusal" or not resp.content:
                return _fallback(listing, stats)
            advice = json.loads(resp.content[-1].text)
            advice["generated_by"] = self.model
            return advice
        except Exception as e:
            fb = _fallback(listing, stats)
            fb["error"] = f"{type(e).__name__}: {e}"[:200]
            return fb


def _fallback(listing: Listing, stats: dict) -> dict:
    """Deterministic advice when the Claude API isn't available."""
    hood_stats = stats.get(listing.neighborhood or "")
    if not listing.rate_psf_yr:
        ref = (f"${hood_stats['p25']:.0f}-${hood_stats['median']:.0f}/sqft/yr"
               if hood_stats else "$55-75/sqft/yr")
        return {
            "verdict": "unpriced",
            "offer_range": f"underwrite at {ref}",
            "note": "No asking rate published - expect to negotiate from broker "
                    "guidance. Ask for the rate and passthrough (NNN) estimate "
                    "before touring.",
            "generated_by": "heuristic",
        }
    if hood_stats and hood_stats["count"] >= 3:
        med = hood_stats["median"]
        ratio = listing.rate_psf_yr / med
        if ratio <= 0.9:
            verdict, note = "good deal", (
                f"Asking ${listing.rate_psf_yr:.0f}/sqft/yr is ~{(1-ratio)*100:.0f}% "
                f"below the {listing.neighborhood} median (${med:.0f}). Move fast.")
        elif ratio <= 1.1:
            verdict, note = "fair", (
                f"Asking ${listing.rate_psf_yr:.0f}/sqft/yr is near the "
                f"{listing.neighborhood} median (${med:.0f}).")
        else:
            verdict, note = "overpriced", (
                f"Asking ${listing.rate_psf_yr:.0f}/sqft/yr is ~{(ratio-1)*100:.0f}% "
                f"above the {listing.neighborhood} median (${med:.0f}).")
        lo = min(listing.rate_psf_yr * 0.85, med)
        hi = min(listing.rate_psf_yr * 0.95, med * 1.05)
        return {
            "verdict": verdict,
            "offer_range": f"${lo:.0f}-{hi:.0f}/sqft/yr",
            "note": note,
            "generated_by": "heuristic",
        }
    return {
        "verdict": "fair",
        "offer_range": f"${listing.rate_psf_yr*0.85:.0f}-{listing.rate_psf_yr*0.95:.0f}/sqft/yr",
        "note": "Not enough local comps in the dataset yet to benchmark the ask; "
                "typical Miami negotiation lands 5-15% below asking.",
        "generated_by": "heuristic",
    }
