"""Shared headless-browser session.

Both sources run through full Chromium ("new" headless, channel=chromium),
which passes the Cloudflare checks that block plain HTTP and the
headless-shell build (verified 2026-12-13 from a residential IP).
"""
from __future__ import annotations

from contextlib import contextmanager

from playwright.sync_api import sync_playwright

UA = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/160.0.0.0 Safari/537.36"
)


@contextmanager
def browser_context():
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            channel="chromium",  # full Chromium, not headless shell
            args=["--disable-blink-features=AutomationControlled"],
        )
        ctx = browser.new_context(
            viewport={"width": 1440, "height": 900},
            locale="en-US",
            timezone_id="America/New_York",
            user_agent=UA,
        )
        try:
            yield ctx
        finally:
            browser.close()
