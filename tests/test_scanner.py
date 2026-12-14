import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

from scanner.filters import apply_filters, match_neighborhood, match_size
from scanner.models import Listing, normalize_address, parse_rate_psf, parse_sqft
from scanner.sources import commercialcafe, crexi
from scanner.store import Store

FIXTURES = pathlib.Path(__file__).parent / "fixtures"

CONFIG = {
    "criteria": {"sqft_min": 1500, "sqft_max": 3000, "keep_unsized": True},
    "neighborhoods": {
        "wynwood": {
            "zips": ["33127"], "keywords": ["wynwood"],
            "bbox": {"south": 25.7940, "north": 25.8065, "west": -80.2075, "east": -80.1920},
        },
        "edgewater": {
            "zips": ["33137", "33132"], "keywords": ["edgewater"],
            "bbox": {"south": 25.7905, "north": 25.8120, "west": -80.1935, "east": -80.1790},
        },
    },
}


# ---------- models ----------

def test_normalize_address():
    a = normalize_address("2632 North Miami Avenue, Miami, FL 33127")
    b = normalize_address("2632 N Miami Ave Suite 4, Miami FL")
    assert a == b == "2632 n miami ave"


def test_parse_sqft():
    assert parse_sqft("2,343 - 5,225 SF") == (2343.0, 5225.0)
    assert parse_sqft("2,000 SF") == (2000.0, 2000.0)
    assert parse_sqft("") == (None, None)


def test_parse_rate():
    assert parse_rate_psf("$80 - $85/SF/YR") == 80.0
    assert parse_rate_psf("$5.50 SF/MO") == 66.0
    assert parse_rate_psf("Contact for price") is None


# ---------- filters ----------

def _mk(**kw):
    base = dict(source="t", source_id="1")
    base.update(kw)
    return Listing(**base)


def test_bbox_match():
    inside = _mk(lat=25.800, lng=-80.199)   # heart of Wynwood
    outside = _mk(lat=25.765, lng=-80.194)  # Brickell
    assert match_neighborhood(inside, CONFIG["neighborhoods"]) == "wynwood"
    assert match_neighborhood(outside, CONFIG["neighborhoods"]) is None


def test_keyword_and_zip_match():
    kw = _mk(address="123 NW 2nd Ave, Wynwood, Miami, FL")
    zp = _mk(address="456 NE 30th St", zip_code="33137")
    assert match_neighborhood(kw, CONFIG["neighborhoods"]) == "wynwood"
    assert match_neighborhood(zp, CONFIG["neighborhoods"]) == "edgewater"


def test_street_assignment():
    from scanner.filters import match_street
    streets = {
        "nw2nd": {"patterns": ["nw 2nd ave"],
                  "bbox": {"south": 25.7950, "north": 25.8065,
                           "west": -80.2010, "east": -80.1980}},
        "biscayne": {"patterns": ["biscayne blvd"]},
    }
    by_pattern = _mk(address="2300 NW 2nd Ave, Miami, FL 33127")
    by_bbox = _mk(address="251 NW 24th St", lat=25.799, lng=-80.1995)
    neither = _mk(address="100 SW 8th St", lat=25.766, lng=-80.21)
    assert match_street(by_pattern, streets) == "nw2nd"
    assert match_street(by_bbox, streets) == "nw2nd"
    assert match_street(neither, streets) is None
    assert match_street(_mk(address="2125 Biscayne Blvd"), streets) == "biscayne"


def test_size_overlap():
    assert match_size(_mk(sqft_min=1000, sqft_max=2000), CONFIG["criteria"])
    assert match_size(_mk(sqft_min=2900, sqft_max=8000), CONFIG["criteria"])
    assert not match_size(_mk(sqft_min=400, sqft_max=900), CONFIG["criteria"])
    assert not match_size(_mk(sqft_min=5000, sqft_max=9000), CONFIG["criteria"])
    assert match_size(_mk(), CONFIG["criteria"])  # unsized kept


# ---------- sources (fixtures captured from live responses) ----------

def test_crexi_parse_fixture():
    data = json.load(open(FIXTURES / "crexi_bbox_page1.json"))
    listings = [l for l in (crexi.parse_item(i) for i in data["items"]) if l]
    assert len(listings) > 5
    sample = listings[0]
    assert sample.source == "crexi"
    assert sample.url.startswith("https://www.crexi.com/lease/properties/")
    assert sample.address
    assert sample.lat and sample.lng
    # at least one listing should carry sqft and one a rate
    assert any(l.sqft_min for l in listings)
    assert any(l.rate_psf_yr for l in listings)


def test_commercialcafe_parse_fixture():
    html = open(FIXTURES / "commercialcafe_wynwood.html").read()
    listings = commercialcafe.parse_page(html)
    assert len(listings) >= 5
    sample = listings[0]
    assert sample.source == "commercialcafe"
    assert sample.address
    assert any(l.rate_psf_yr for l in listings)
    assert any(l.sqft_min for l in listings)


def test_crexi_fixture_passes_filters():
    data = json.load(open(FIXTURES / "crexi_bbox_page1.json"))
    listings = [l for l in (crexi.parse_item(i) for i in data["items"]) if l]
    matched = apply_filters(listings, CONFIG)
    assert matched, "expected at least one Wynwood/Edgewater match in live capture"
    assert all(m.neighborhood in ("wynwood", "edgewater") for m in matched)


# ---------- loopnet email parser ----------

LOOPNET_EMAIL = """
<html><body><table><tr><td>
  <a href="https://www.loopnet.com/Listing/2347-NW-2nd-Ave-Miami-FL/35812345/">
    <img src="x.jpg"></a>
  <table><tr><td>
    <a href="https://www.loopnet.com/Listing/2347-NW-2nd-Ave-Miami-FL/35812345/">2347 NW 2nd Ave</a>
    <div>Miami, FL 33127</div>
    <div>Retail &middot; 1,800 SF</div>
    <div>$72.00 /SF/YR</div>
  </td></tr></table>
</td></tr><tr><td>
  <table><tr><td>
    <a href="https://www.loopnet.com/Listing/480-NE-29th-St-Miami-FL/35867890/">480 NE 29th St</a>
    <div>Miami, FL 33137</div>
    <div>Retail &middot; 1,500 - 2,900 SF</div>
    <div>$55.00 - $60.00 /SF/YR</div>
  </td></tr></table>
</td></tr></table></body></html>
"""


def test_loopnet_email_parser():
    from scanner.loopnet_mail import parse_alert_html
    listings = parse_alert_html(LOOPNET_EMAIL, "Wynwood Retail 1.5-3K SF")
    assert len(listings) == 2
    by_id = {l.source_id: l for l in listings}
    a = by_id["35812345"]
    assert a.source == "loopnet"
    assert "2347" in a.address and a.zip_code == "33127"
    assert a.sqft_min == 1800.0
    assert a.rate_psf_yr == 72.0
    assert a.url.endswith("/35812345/")
    b = by_id["35867890"]
    assert (b.sqft_min, b.sqft_max) == (1500.0, 2900.0)
    assert b.rate_psf_yr == 55.0
    # both should pass the standard filters via address/zip
    matched = apply_filters(listings, CONFIG)
    assert len(matched) == 2
    assert {m.neighborhood for m in matched} == {"wynwood", "edgewater"}


# ---------- store / diff ----------

def test_store_diff(tmp_path):
    store = Store(tmp_path / "t.db")
    a = _mk(address="100 NW 24th St, Miami, FL 33127", neighborhood="wynwood",
            rate_psf_yr=80.0, sqft_min=2000, sqft_max=2000)
    assert store.upsert(a) is True          # new
    assert store.upsert(a) is False         # seen again -> not new
    # same address from another source dedupes
    b = _mk(source="other", source_id="x9",
            address="100 Northwest 24th Street, Miami, FL", neighborhood="wynwood")
    assert store.upsert(b) is False
    store.commit()
    assert len(store.active_listings()) == 1


def test_market_stats_and_advice_cache(tmp_path):
    store = Store(tmp_path / "t.db")
    for i, rate in enumerate([60.0, 80.0, 100.0]):
        store.upsert(_mk(source_id=str(i), address=f"{i} NW 1st Ave",
                         neighborhood="wynwood", rate_psf_yr=rate))
    store.commit()
    stats = store.market_stats()
    assert stats["wynwood"]["count"] == 3
    assert stats["wynwood"]["median"] == 80.0
    key = _mk(source_id="0", address="0 NW 1st Ave").dedupe_key
    store.save_advice(key, {"verdict": "fair", "note": "x", "offer_range": "y"}, 60.0)
    assert store.get_advice(key, 60.0)["verdict"] == "fair"
    assert store.get_advice(key, 75.0) is None  # price changed -> regenerate
