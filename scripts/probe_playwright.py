#!/usr/bin/env python3
"""Probe sources through a real browser engine (Playwright Chromium).

Captures:
- Crexi: the request body + response JSON of api.crexi.com/assets/search
- CommercialCafe: rendered Wynwood retail page HTML

Saves fixtures under tests/fixtures/ for scraper development.
"""
import json
import pathlib
import sys

from playwright.sync_api import sync_playwright

FIXTURES = pathlib.Path(__file__).resolve().parent.parent / "tests" / "fixtures"
FIXTURES.mkdir(parents=True, exist_ok=True)

CREXI_SEARCH_URL = (
    "https://www.crexi.com/lease/properties/FL/Miami?types%5B%5D=Retail"
)
CCAFE_URL = "https://www.commercialcafe.com/retail/us/fl/wynwood"


def probe_crexi(browser):
    print("--- Crexi ---")
    ctx = browser.new_context(
        viewport={"width": 1440, "height": 900},
        locale="en-US",
        timezone_id="America/New_York",
    )
    page = ctx.new_page()
    captured = []

    def on_response(resp):
        if "api.crexi.com" in resp.url and "search" in resp.url.lower():
            try:
                body = resp.json()
            except Exception:
                body = None
            req = resp.request
            captured.append(
                {
                    "url": resp.url,
                    "status": resp.status,
                    "method": req.method,
                    "post_data": req.post_data,
                    "json": body,
                }
            )
            print(f"  captured {req.method} {resp.url} -> {resp.status}")

    page.on("response", on_response)
    try:
        page.goto(CREXI_SEARCH_URL, wait_until="domcontentloaded", timeout=60000)
        page.wait_for_timeout(12000)
        print(f"  page title: {page.title()!r}")
    except Exception as e:
        print(f"  navigation failed: {e}")

    ok = [c for c in captured if c["status"] == 200 and c["json"]]
    if ok:
        out = FIXTURES / "crexi_search_capture.json"
        out.write_text(json.dumps(ok, indent=2)[:2_000_000])
        print(f"  SAVED {len(ok)} capture(s) -> {out}")
    else:
        print(f"  NO usable captures (total seen: {len(captured)})")
        for c in captured:
            print(f"    {c['method']} {c['url']} -> {c['status']}")
    ctx.close()
    return bool(ok)


def probe_commercialcafe(browser):
    print("--- CommercialCafe ---")
    ctx = browser.new_context(
        viewport={"width": 1440, "height": 900},
        locale="en-US",
        timezone_id="America/New_York",
    )
    page = ctx.new_page()
    try:
        page.goto(CCAFE_URL, wait_until="domcontentloaded", timeout=60000)
        page.wait_for_timeout(8000)
        title = page.title()
        html = page.content()
        print(f"  page title: {title!r}, html {len(html)} bytes")
        if "just a moment" in title.lower() or len(html) < 20000:
            print("  LOOKS BLOCKED")
            ctx.close()
            return False
        out = FIXTURES / "commercialcafe_wynwood.html"
        out.write_text(html)
        print(f"  SAVED -> {out}")
        ctx.close()
        return True
    except Exception as e:
        print(f"  failed: {e}")
        ctx.close()
        return False


def main():
    headless = "--headed" not in sys.argv
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=headless,
            channel=None,
            args=["--disable-blink-features=AutomationControlled"],
        )
        crexi_ok = probe_crexi(browser)
        ccafe_ok = probe_commercialcafe(browser)
        browser.close()

    print("=" * 50)
    print(f"crexi (browser):          {'OK' if crexi_ok else 'BLOCKED'}")
    print(f"commercialcafe (browser): {'OK' if ccafe_ok else 'BLOCKED'}")


if __name__ == "__main__":
    main()
