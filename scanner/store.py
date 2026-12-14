"""SQLite persistence for listings and advisor notes."""
from __future__ import annotations

import json
import sqlite3
import time
from dataclasses import asdict
from pathlib import Path

from .models import Listing

SCHEMA = """
CREATE TABLE IF NOT EXISTS listings (
    dedupe_key   TEXT PRIMARY KEY,
    source       TEXT NOT NULL,
    source_id    TEXT NOT NULL,
    data         TEXT NOT NULL,          -- JSON of the Listing
    neighborhood TEXT,
    rate_psf_yr  REAL,
    sqft_min     REAL,
    sqft_max     REAL,
    first_seen   REAL NOT NULL,          -- unix ts
    last_seen    REAL NOT NULL,
    active       INTEGER NOT NULL DEFAULT 1,
    advice_json  TEXT,                   -- cached advisor's take
    advice_rate  REAL                    -- rate the advice was generated for
);
CREATE INDEX IF NOT EXISTS idx_listings_active ON listings(active, neighborhood);
CREATE TABLE IF NOT EXISTS runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    started REAL, finished REAL,
    fetched INTEGER, matched INTEGER, new INTEGER,
    notes TEXT
);
"""


class Store:
    def __init__(self, path: str | Path):
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        self.db = sqlite3.connect(str(path))
        self.db.row_factory = sqlite3.Row
        self.db.executescript(SCHEMA)

    def is_empty(self) -> bool:
        return self.db.execute("SELECT COUNT(*) FROM listings").fetchone()[0] == 0

    def upsert(self, listing: Listing, now: float | None = None) -> bool:
        """Insert or refresh a listing. Returns True when it's NEW."""
        now = now or time.time()
        key = listing.dedupe_key
        row = self.db.execute(
            "SELECT dedupe_key FROM listings WHERE dedupe_key = ?", (key,)
        ).fetchone()
        data = json.dumps(asdict(listing), default=str)
        if row:
            self.db.execute(
                "UPDATE listings SET data=?, neighborhood=?, rate_psf_yr=?, "
                "sqft_min=?, sqft_max=?, last_seen=?, active=1 WHERE dedupe_key=?",
                (data, listing.neighborhood, listing.rate_psf_yr,
                 listing.sqft_min, listing.sqft_max, now, key),
            )
            return False
        self.db.execute(
            "INSERT INTO listings (dedupe_key, source, source_id, data, neighborhood,"
            " rate_psf_yr, sqft_min, sqft_max, first_seen, last_seen, active)"
            " VALUES (?,?,?,?,?,?,?,?,?,?,1)",
            (key, listing.source, listing.source_id, data, listing.neighborhood,
             listing.rate_psf_yr, listing.sqft_min, listing.sqft_max, now, now),
        )
        return True

    def mark_stale(self, seen_keys: set[str], grace_days: float = 7.0):
        """Deactivate listings not seen for `grace_days` (likely leased/pulled)."""
        cutoff = time.time() - grace_days * 86400
        self.db.execute(
            "UPDATE listings SET active=0 WHERE last_seen < ? AND active=1", (cutoff,)
        )

    def active_listings(self) -> list[sqlite3.Row]:
        return self.db.execute(
            "SELECT * FROM listings WHERE active=1 ORDER BY first_seen DESC"
        ).fetchall()

    def market_stats(self) -> dict[str, dict]:
        """Per-neighborhood asking-rate stats from active priced listings."""
        stats: dict[str, dict] = {}
        for hood in ("wynwood", "edgewater"):
            rates = [
                r[0] for r in self.db.execute(
                    "SELECT rate_psf_yr FROM listings WHERE active=1 AND"
                    " neighborhood=? AND rate_psf_yr IS NOT NULL ORDER BY rate_psf_yr",
                    (hood,),
                ).fetchall()
            ]
            if rates:
                n = len(rates)
                stats[hood] = {
                    "count": n,
                    "median": rates[n // 2],
                    "p25": rates[n // 4],
                    "p75": rates[(3 * n) // 4],
                    "min": rates[0],
                    "max": rates[-1],
                }
        return stats

    def get_advice(self, dedupe_key: str, current_rate: float | None):
        row = self.db.execute(
            "SELECT advice_json, advice_rate FROM listings WHERE dedupe_key=?",
            (dedupe_key,),
        ).fetchone()
        if not row or not row["advice_json"]:
            return None
        if (row["advice_rate"] or None) != (current_rate or None):
            return None  # price changed -> regenerate
        return json.loads(row["advice_json"])

    def save_advice(self, dedupe_key: str, advice: dict, rate: float | None):
        self.db.execute(
            "UPDATE listings SET advice_json=?, advice_rate=? WHERE dedupe_key=?",
            (json.dumps(advice), rate, dedupe_key),
        )

    def record_run(self, started: float, fetched: int, matched: int, new: int, notes: str = ""):
        self.db.execute(
            "INSERT INTO runs (started, finished, fetched, matched, new, notes)"
            " VALUES (?,?,?,?,?,?)",
            (started, time.time(), fetched, matched, new, notes),
        )

    def commit(self):
        self.db.commit()

    def listing_from_row(self, row: sqlite3.Row) -> Listing:
        data = json.loads(row["data"])
        data.pop("raw", None)
        return Listing(**{**data, "raw": {}})
