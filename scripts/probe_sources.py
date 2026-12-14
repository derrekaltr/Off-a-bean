#!/usr/bin/env python3
"""Probe each candidate listing source from this machine's IP.

Reports HTTP status + a sniff of the body so we know which sources are
usable with plain HTTP before building scrapers. Run: python3 scripts/probe_sources.py
"""
import json
import sys
import urllib.request
import urllib.error

UA = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)

BROWSER_HEADERS = {
    "User-Agent": UA,
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}


def probe(name, url, method="GET", body=None, headers=None):
    hdrs = dict(BROWSER_HEADERS)
    if headers:
        hdrs.update(headers)
    data = json.dumps(body).encode() if body is not None else None
    if data is not None:
        hdrs["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=hdrs, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            raw = resp.read()
            text = raw.decode("utf-8", errors="replace")
            print(f"[{name}] {method} {url}\n  -> HTTP {resp.status}, {len(raw)} bytes")
            snippet = text[:300].replace("\n", " ")
            print(f"  body starts: {snippet!r}\n")
            return resp.status, text
    except urllib.error.HTTPError as e:
        body_text = ""
        try:
            body_text = e.read().decode("utf-8", errors="replace")[:200]
        except Exception:
            pass
        print(f"[{name}] {method} {url}\n  -> HTTP ERROR {e.code} {e.reason}; body: {body_text!r}\n")
        return e.code, body_text
    except Exception as e:
        print(f"[{name}] {method} {url}\n  -> FAILED: {type(e).__name__}: {e}\n")
        return None, ""


def main():
    results = {}

    # Crexi unofficial JSON search endpoint (used by their frontend).
    results["crexi"] = probe(
        "crexi",
        "https://api.crexi.com/assets/search",
        method="POST",
        body={
            "count": 25,
            "offset": 0,
            "types": ["Retail", "Restaurant"],
            "occupancy": "lease",
            "placeIds": [],
            "mapCenter": {"latitude": 25.801, "longitude": -80.195},
        },
        headers={"Accept": "application/json", "Origin": "https://www.crexi.com",
                 "Referer": "https://www.crexi.com/"},
    )[0]

    # Aggregator HTML pages.
    results["commercialcafe"] = probe(
        "commercialcafe", "https://www.commercialcafe.com/retail/us/fl/wynwood"
    )[0]
    results["42floors"] = probe(
        "42floors", "https://42floors.com/for-lease/retail/us/fl/wynwood"
    )[0]
    results["commercialsearch"] = probe(
        "commercialsearch", "https://www.commercialsearch.com/retail/us/fl/wynwood/"
    )[0]
    results["cityfeet"] = probe(
        "cityfeet", "https://www.cityfeet.com/cont/wynwood-miami-fl/retail-space-for-lease"
    )[0]

    print("=" * 60)
    print("SUMMARY")
    for name, status in results.items():
        verdict = "OK" if status == 200 else "BLOCKED/UNAVAILABLE"
        print(f"  {name:20s} HTTP {status}  {verdict}")


if __name__ == "__main__":
    sys.exit(main())
