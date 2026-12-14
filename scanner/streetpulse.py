"""Street foot-traffic reports.

Two layers, pushed to the HQ panel's /api/sync/streets:
1. Advisor brief (qualitative, via the Claude API) — works today.
2. Hourly busyness profiles aggregated from each street's anchor venues via
   the BestTime API — activates when BESTTIME_API_KEY is set in .env.

Run: python -m scanner.streetpulse
(Briefs regenerate on every run — it's 5 cheap calls, run it weekly or
after anything changes. The scanner's launchd job does NOT run this.)
"""
from __future__ import annotations

import json
import os
import sys
import time
import urllib.parse
import urllib.request

from .config import load_config

DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

BRIEF_SYSTEM = (
    "You are a Miami retail site-selection advisor for a coffee shop "
    "(1,500-3,000 sqft, counter + seating, strongest revenue window "
    "7am-12pm) choosing between streets in Wynwood and Edgewater. Write a "
    "street brief in markdown: **bold one-line verdict for a coffee shop**, "
    "then 3-5 tight bullets covering who is on this street and when "
    "(daypart pattern, weekday vs weekend), morning-traffic reality, "
    "co-tenancy and anchors, and rent/positioning context. End with "
    "'**Watch out:**' and the single biggest risk. Ground yourself in "
    "known facts: Wynwood draws ~3M visitors/yr but traffic is uneven and "
    "event-driven, concentrated on NW 2nd Ave and NW 3rd Ave (The Real "
    "Deal, Dec 2025); the neighborhood historically skews afternoon/evening "
    "and weekend, with locals' morning traffic still developing; Edgewater "
    "is dense new residential towers along Biscayne Blvd with "
    "neighborhood-serving retail, strong AM local base, far less tourism. "
    "Be honest when a street is weak for mornings. Under 150 words."
)


def _hq_post(config: dict, path: str, payload: dict) -> dict:
    url = (config.get("hq") or {}).get("url", "").rstrip("/")
    token = os.environ.get("HQ_SYNC_TOKEN", "")
    req = urllib.request.Request(
        f"{url}{path}", data=json.dumps(payload).encode(),
        headers={"Authorization": f"Bearer {token}",
                 "Content-Type": "application/json"},
        method="POST")
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.loads(resp.read().decode())


# ---------------- BestTime quantitative layer ----------------

def besttime_profile(venue: str, api_key: str) -> list[list[int]] | None:
    """Return 7x24 busyness arrays (Mon..Sun, 0-100) for one venue."""
    name, _, address = venue.partition(",")
    params = urllib.parse.urlencode({
        "api_key_private": api_key,
        "venue_name": name.strip(),
        "venue_address": address.strip() or "Miami, FL",
    })
    req = urllib.request.Request(
        f"https://besttime.app/api/v1/forecasts?{params}", method="POST")
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            data = json.loads(resp.read().decode())
    except Exception as e:
        print(f"  besttime failed for {name.strip()}: {e}", file=sys.stderr)
        return None
    analysis = data.get("analysis") or []
    if len(analysis) != 7:
        return None
    # BestTime days start Monday; day_raw is 24 hourly values starting 6am.
    out = []
    for day in analysis:
        raw = day.get("day_raw") or []
        if len(raw) != 24:
            return None
        hours = [0] * 24
        for i, v in enumerate(raw):
            hours[(6 + i) % 24] = int(v)
        out.append(hours)
    return out


def aggregate(profiles: list[list[list[int]]]) -> dict:
    """Average venue profiles into one street profile + scores."""
    week = [[0.0] * 24 for _ in range(7)]
    for prof in profiles:
        for d in range(7):
            for h in range(24):
                week[d][h] += prof[d][h]
    n = len(profiles)
    week = [[round(v / n) for v in day] for day in week]
    peak = max(max(day) for day in week) or 1
    weekday_morning = sum(week[d][h] for d in range(5) for h in (7, 8, 9, 10)) / 20
    weekday_evening = sum(week[d][h] for d in range(5) for h in (17, 18, 19, 20)) / 20
    weekend = sum(sum(week[d]) for d in (5, 6)) / 2
    weekdays = sum(sum(week[d]) for d in range(5)) / 5
    return {
        "week": week,
        "venues": n,
        "morning_score": round(100 * weekday_morning / peak),
        "evening_score": round(100 * weekday_evening / peak),
        "weekend_ratio": round(weekend / weekdays, 2) if weekdays else None,
    }


# ---------------- Advisor brief layer ----------------

def write_brief(key: str, cfg: dict, profile: dict | None) -> str:
    import anthropic
    client = anthropic.Anthropic()
    detail = f"Street: {cfg['label']} (segment '{key}')\n"
    detail += "Anchor businesses: " + "; ".join(
        a.split(",")[0] for a in cfg.get("anchors", [])) + "\n"
    if profile:
        detail += (
            f"Measured busyness (0-100 rel. to street peak): weekday-morning "
            f"score {profile['morning_score']}, weekday-evening score "
            f"{profile['evening_score']}, weekend/weekday volume ratio "
            f"{profile['weekend_ratio']}.\n")
    else:
        detail += "No quantitative busyness data yet - reason from known patterns.\n"
    resp = client.messages.create(
        model="claude-opus-5-5", max_tokens=1024, system=BRIEF_SYSTEM,
        output_config={"effort": "low"},
        messages=[{"role": "user", "content": detail}])
    return "".join(b.text for b in resp.content if b.type == "text").strip()


def main() -> int:
    config = load_config()
    streets = config.get("streets") or {}
    bt_key = os.environ.get("BESTTIME_API_KEY", "")

    payload = []
    for key, cfg in streets.items():
        profile = None
        if bt_key:
            profs = []
            for venue in cfg.get("anchors", []):
                p = besttime_profile(venue, bt_key)
                if p:
                    profs.append(p)
                time.sleep(1)
            if profs:
                profile = aggregate(profs)
                print(f"[{key}] busyness from {len(profs)} venues, "
                      f"morning score {profile['morning_score']}")
        brief = ""
        try:
            brief = write_brief(key, cfg, profile)
            print(f"[{key}] brief written ({len(brief)} chars)")
        except Exception as e:
            print(f"[{key}] brief failed: {e}", file=sys.stderr)
        payload.append({
            "key": key,
            "label": cfg["label"],
            "brief": brief,
            "profile": profile,
        })

    result = _hq_post(config, "/api/sync/streets", {"streets": payload})
    print("hq streets sync:", result)
    return 0


if __name__ == "__main__":
    sys.exit(main())
