"""LoopNet alert-email ingestion.

LoopNet can't be scraped (Akamai), but its saved-search alert emails carry
the new listings. This module polls the inbox over IMAP, parses listing
blocks out of unread LoopNet alerts, and runs them through the exact same
pipeline as scraped listings: filter -> store -> advisor's take -> iMessage
to the partner group -> HQ sync -> dashboard publish.

Needs in .env:
  GMAIL_USER=you@domain.com
  GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx   (Google App Password, 2FA required)

Run: python -m scanner.loopnet_mail   (the transcriber worker also runs it
every 10 minutes when the credentials are present)
"""
from __future__ import annotations

import email
import email.header
import imaplib
import os
import re
import sys

from bs4 import BeautifulSoup

from . import dashboard, hq_sync
from .advice import Advisor
from .config import load_config, resolve_path
from .filters import apply_filters
from .models import Listing, parse_rate_psf, parse_sqft
from .notify import imessage
from .store import Store

IMAP_HOST = "imap.gmail.com"
FROM_FILTER = "loopnet"  # matches the display name; real sender is secure.costargroup.com
LISTING_URL = re.compile(r"https?://(?:www\.)?loopnet\.com/Listing/[^\s\"'<>]+", re.I)


def parse_alert_html(html: str, subject: str = "") -> list[Listing]:
    """Pull listing blocks out of a LoopNet alert email.

    Tolerant by design: finds anchors to /Listing/ URLs and mines the
    surrounding table-cell text for address / size / rate.
    """
    soup = BeautifulSoup(html, "html.parser")
    listings: dict[str, Listing] = {}
    for a in soup.find_all("a", href=True):
        m = LISTING_URL.search(a["href"])
        if not m:
            continue
        url = m.group(0).split("?")[0]
        idm = re.search(r"/(\d+)/?$", url)
        sid = idm.group(1) if idm else url
        if sid in listings:
            # Merge: prefer a block that has more text around it.
            pass
        # Climb to a container with enough text to describe the listing.
        node = a
        text = ""
        for _ in range(6):
            node = node.parent
            if node is None:
                break
            text = node.get_text(" ", strip=True)
            if len(text) > 60:
                break
        if not text:
            continue

        # Address: LoopNet blocks typically lead with "123 NW 2nd Ave" and
        # often include "Miami, FL 33127".
        addr = ""
        am = re.search(
            r"(\d{2,6}[^,|]{3,60}?(?:Ave|Avenue|St|Street|Blvd|Boulevard|"
            r"Rd|Road|Dr|Drive|Way|Ct|Court|Ter|Terrace|Pl|Place)[^,|]{0,20})"
            r"[,\s]+(?:Miami[^,]*,\s*FL(?:\s*\d{5})?)?",
            text, re.I)
        if am:
            addr = am.group(0).strip(" ,|")
        zm = re.search(r"\b(331\d{2})\b", text)

        sqft_min, sqft_max = parse_sqft(
            (re.search(r"([\d,]+(?:\s*-\s*[\d,]+)?\s*SF)", text, re.I) or [None, ""])[1] or "")
        rate_m = re.search(r"\$\s*[\d,.]+(?:\s*-\s*\$?\s*[\d,.]+)?\s*/?\s*SF\s*/?\s*(?:YR|Year|MO)", text, re.I)
        rate_text = rate_m.group(0) if rate_m else ""

        existing = listings.get(sid)
        if existing and len(existing.description) >= len(text):
            continue
        listings[sid] = Listing(
            source="loopnet",
            source_id=sid,
            title=(a.get_text(strip=True) or addr or "LoopNet listing")[:120],
            address=addr,
            zip_code=zm.group(1) if zm else "",
            sqft_min=sqft_min,
            sqft_max=sqft_max,
            rate_psf_yr=parse_rate_psf(rate_text),
            rate_text=rate_text,
            property_type="Retail",
            url=url,
            description=text[:400],
            raw={"email_subject": subject},
        )
    return list(listings.values())


def _fetch_unread_alerts(user: str, password: str) -> list[tuple[str, str]]:
    """Return [(subject, html)] of unread LoopNet emails, marking them read."""
    out = []
    imap = imaplib.IMAP4_SSL(IMAP_HOST)
    try:
        imap.login(user, password)
        imap.select("INBOX")
        _, data = imap.search(None, f'(UNSEEN FROM "{FROM_FILTER}")')
        for num in (data[0].split() if data and data[0] else []):
            _, msg_data = imap.fetch(num, "(RFC822)")
            msg = email.message_from_bytes(msg_data[0][1])
            subject = str(email.header.make_header(
                email.header.decode_header(msg.get("Subject", ""))))
            html = ""
            for part in msg.walk():
                if part.get_content_type() == "text/html":
                    payload = part.get_payload(decode=True)
                    if payload:
                        html = payload.decode(
                            part.get_content_charset() or "utf-8", "replace")
            if html:
                out.append((subject, html))
    finally:
        try:
            imap.logout()
        except Exception:
            pass
    return out


def process() -> str:
    config = load_config()  # loads .env first — it defines the Gmail creds
    user = os.environ.get("GMAIL_USER", "")
    password = os.environ.get("GMAIL_APP_PASSWORD", "")
    if not user or not password:
        return "loopnet mail: GMAIL_USER / GMAIL_APP_PASSWORD not set, skipping"
    alerts = _fetch_unread_alerts(user, password)
    if not alerts:
        return "loopnet mail: no new alerts"

    parsed: list[Listing] = []
    for subject, html in alerts:
        batch = parse_alert_html(html, subject)
        # Neighborhood fallback from the saved-search name in the subject.
        hood = ("wynwood" if "wynwood" in subject.lower()
                else "edgewater" if "edgewater" in subject.lower() else "")
        for lst in batch:
            if hood and not lst.neighborhood:
                lst.raw["subject_hood"] = hood
        parsed.extend(batch)
    if not parsed:
        return f"loopnet mail: {len(alerts)} alert(s), 0 listings parsed"

    matched = apply_filters(parsed, config)
    # Subject-based fallback for listings whose address didn't geocode a hood.
    for lst in parsed:
        if lst not in matched and lst.raw.get("subject_hood"):
            lst.neighborhood = lst.raw["subject_hood"]
            matched.append(lst)

    store = Store(resolve_path(config, "db"))
    advisor = Advisor(config)
    new = []
    for lst in matched:
        if store.upsert(lst):
            new.append(lst)
    store.commit()
    if not new:
        return f"loopnet mail: {len(matched)} parsed, 0 new"

    stats = store.market_stats()
    errors = []
    for lst in new:
        advice = advisor.advise(lst, stats)
        store.save_advice(lst.dedupe_key, advice, lst.rate_psf_yr)
        store.commit()
        msg = imessage.format_listing_message(lst, advice).replace(
            "New spot", "New LoopNet spot")
        errors += imessage.send_all(config, msg)

    dashboard.render(store, resolve_path(config, "dashboard"))
    try:
        hq_sync.push(store, config)
    except Exception as e:
        errors.append(f"hq: {e}")
    status = f"loopnet mail: {len(new)} new listing(s) texted"
    if errors:
        status += f" (warnings: {'; '.join(errors)[:200]})"
    return status


if __name__ == "__main__":
    print(process())
    sys.exit(0)
