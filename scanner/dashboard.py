"""Render the static dashboard (dashboard/index.html) from the DB."""
from __future__ import annotations

import datetime
import json
import time
from pathlib import Path

from jinja2 import Template

TEMPLATE = Template("""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Off a Bean — Site Hunt</title>
<style>
  :root { --bg:#faf6f0; --card:#fff; --ink:#2b2118; --accent:#8b5a2b; --new:#1a7f37; }
  * { box-sizing: border-box; }
  body { margin:0; font-family: -apple-system, 'Helvetica Neue', sans-serif;
         background:var(--bg); color:var(--ink); }
  header { padding:28px 32px 10px; }
  h1 { margin:0 0 4px; font-size:26px; letter-spacing:-0.5px; }
  .sub { color:#7a6a58; font-size:14px; }
  .filters { padding:10px 32px 8px; display:flex; gap:8px; flex-wrap:wrap;
             position:sticky; top:0; background:var(--bg); z-index:10; }
  .filters button { border:1px solid #d8cbb8; background:#fff; border-radius:999px;
    padding:9px 16px; font-size:14px; cursor:pointer; color:var(--ink);
    min-height:40px; }
  .filters button.on { background:var(--accent); color:#fff; border-color:var(--accent); }
  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(330px,1fr));
          gap:18px; padding:18px 32px 48px; }
  @media (max-width: 700px) {
    header { padding:18px 16px 6px; }
    h1 { font-size:21px; }
    .sub { font-size:13px; line-height:1.4; }
    .filters { padding:8px 16px 8px; overflow-x:auto; flex-wrap:nowrap;
               -webkit-overflow-scrolling:touch; scrollbar-width:none; }
    .filters::-webkit-scrollbar { display:none; }
    .filters button { flex:0 0 auto; }
    .grid { grid-template-columns:1fr; gap:14px; padding:12px 16px 40px; }
    .card img, .noimg { height:200px; }
    .title { font-size:16.5px; }
    .meta { font-size:14px; }
    .advice { font-size:13.5px; }
    footer { padding:0 16px 32px; }
  }
  .card { background:var(--card); border-radius:14px; overflow:hidden;
          box-shadow:0 1px 4px rgba(43,33,24,.08); display:flex; flex-direction:column;
          position:relative; }
  .card a.cardlink { position:absolute; inset:0; z-index:1; }
  .card:active { transform:scale(.99); }
  @media (hover:hover) { .card:hover { box-shadow:0 3px 14px rgba(43,33,24,.16); } }
  .card img { width:100%; height:170px; object-fit:cover; background:#e8dfd2; }
  .noimg { width:100%; height:170px; background:linear-gradient(135deg,#e8dfd2,#d8c6ad);
           display:flex; align-items:center; justify-content:center; color:#9a8768; font-size:40px; }
  .body { padding:14px 16px 16px; display:flex; flex-direction:column; gap:7px; flex:1; }
  .top { display:flex; justify-content:space-between; align-items:start; gap:8px; }
  .title { font-weight:650; font-size:15.5px; line-height:1.25; }
  .title a { color:inherit; text-decoration:none; }
  .title a:hover { color:var(--accent); }
  .badge { font-size:11px; font-weight:700; padding:3px 8px; border-radius:999px; white-space:nowrap; }
  .badge.new { background:var(--new); color:#fff; }
  .badge.hood { background:#efe6d8; color:#6b5335; }
  .meta { font-size:13.5px; color:#574835; }
  .price { font-weight:650; color:var(--accent); }
  .advice { margin-top:4px; background:#f6efe4; border-left:3px solid var(--accent);
            border-radius:0 8px 8px 0; padding:9px 11px; font-size:13px; line-height:1.45; }
  .advice .v { font-weight:700; text-transform:uppercase; font-size:11px; letter-spacing:.4px; }
  .v.gooddeal { color:var(--new); } .v.fair { color:#8a6d00; }
  .v.overpriced { color:#b32020; } .v.unpriced { color:#666; }
  .offer { font-weight:600; }
  .src { margin-top:auto; font-size:11.5px; color:#9a8768; padding-top:6px; }
  footer { padding:0 32px 36px; font-size:12px; color:#9a8768; }
</style>
</head>
<body>
<header>
  <h1>☕ Off a Bean — Site Hunt</h1>
  <div class="sub">{{ listings|length }} active retail listings · Wynwood &amp; Edgewater ·
    1,500–3,000 sqft target · updated {{ updated }}</div>
</header>
<div class="filters">
  <button class="on" data-f="all">All</button>
  <button data-f="wynwood">Wynwood</button>
  <button data-f="edgewater">Edgewater</button>
  <button data-f="new">New (48h)</button>
</div>
<div class="grid">
{% for l in listings %}
  <div class="card" data-hood="{{ l.neighborhood }}" data-new="{{ 1 if l.is_new else 0 }}">
    <a class="cardlink" href="{{ l.url }}" target="_blank"
       aria-label="Open listing: {{ l.title or l.address }}"></a>
    {% if l.photo_url %}<img src="{{ l.photo_url }}" alt="" loading="lazy">
    {% else %}<div class="noimg">☕</div>{% endif %}
    <div class="body">
      <div class="top">
        <div class="title">{{ l.title or l.address }}</div>
        <div>
          {% if l.is_new %}<span class="badge new">NEW</span>{% endif %}
          <span class="badge hood">{{ l.neighborhood|title }}</span>
        </div>
      </div>
      <div class="meta">{{ l.address }}</div>
      <div class="meta">{{ l.sqft_display }} · <span class="price">{{ l.price_display }}</span>
        {% if l.monthly %} · ≈${{ '{:,.0f}'.format(l.monthly) }}/mo{% endif %}</div>
      {% if l.advice %}
      <div class="advice">
        <span class="v {{ l.advice.verdict|replace(' ','') }}">{{ l.advice.verdict }}</span>
        {% if l.advice.offer_range %} · <span class="offer">offer: {{ l.advice.offer_range }}</span>{% endif %}<br>
        {{ l.advice.note }}
      </div>
      {% endif %}
      <div class="src">via {{ l.source }} · first seen {{ l.first_seen_str }}</div>
    </div>
  </div>
{% endfor %}
</div>
<footer>Advisor notes are automated guidance from market data, not a formal appraisal or legal advice.
Sources: Crexi, CommercialCafe. LoopNet inventory arrives via your saved-search email alerts.</footer>
<script>
document.querySelectorAll('.filters button').forEach(b => b.onclick = () => {
  document.querySelectorAll('.filters button').forEach(x => x.classList.remove('on'));
  b.classList.add('on');
  const f = b.dataset.f;
  document.querySelectorAll('.card').forEach(c => {
    const show = f === 'all' || c.dataset.hood === f || (f === 'new' && c.dataset.new === '1');
    c.style.display = show ? '' : 'none';
  });
});
</script>
</body>
</html>
""")


def render(store, out_path: str | Path):
    now = time.time()
    rows = store.active_listings()
    items = []
    for row in rows:
        lst = store.listing_from_row(row)
        advice = json.loads(row["advice_json"]) if row["advice_json"] else None
        items.append({
            "title": lst.title, "address": lst.address, "url": lst.url,
            "photo_url": lst.photo_url, "neighborhood": lst.neighborhood or "",
            "sqft_display": lst.sqft_display, "price_display": lst.price_display,
            "monthly": lst.monthly_estimate(), "source": lst.source,
            "advice": advice,
            "is_new": (now - row["first_seen"]) < 48 * 3600,
            "first_seen_str": datetime.datetime.fromtimestamp(
                row["first_seen"]).strftime("%b %-d"),
        })
    out = Path(out_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(TEMPLATE.render(
        listings=items,
        updated=datetime.datetime.now().strftime("%b %-d, %-I:%M %p"),
    ))
    return out
