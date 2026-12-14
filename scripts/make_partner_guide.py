#!/usr/bin/env python3
"""Generate the partner SOP/tutorial PDF for Off a Bean HQ.

Output: .context/Off-a-Bean-HQ-Partner-Guide.pdf  (contains the passcode —
keep it out of git; .context/ is ignored).
"""
import pathlib

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    HRFlowable, Image, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table,
    TableStyle,
)

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / ".context" / "Off-a-Bean-HQ-Partner-Guide.pdf"
SHOTS = ROOT / ".context"

# Brand palette
ESPRESSO = colors.HexColor("#2b2118")
CARAMEL = colors.HexColor("#8b5a2b")
CARAMEL_DARK = colors.HexColor("#6e4418")
CREAM = colors.HexColor("#faf6f0")
CREMA = colors.HexColor("#f6efe4")
SOFT = colors.HexColor("#6f6050")
MINT = colors.HexColor("#1a7f37")

ss = getSampleStyleSheet()
H1 = ParagraphStyle("H1", parent=ss["Title"], textColor=ESPRESSO, fontSize=26,
                    leading=31, alignment=0, spaceAfter=2)
H2 = ParagraphStyle("H2", parent=ss["Heading1"], textColor=CARAMEL_DARK,
                    fontSize=15, leading=19, spaceBefore=14, spaceAfter=4)
H3 = ParagraphStyle("H3", parent=ss["Heading2"], textColor=ESPRESSO,
                    fontSize=11.5, leading=15, spaceBefore=8, spaceAfter=2)
BODY = ParagraphStyle("Body", parent=ss["Normal"], textColor=ESPRESSO,
                      fontSize=10, leading=14.5, spaceAfter=5)
MUTED = ParagraphStyle("Muted", parent=BODY, textColor=SOFT, fontSize=9,
                       leading=13)
STEP = ParagraphStyle("Step", parent=BODY, leftIndent=16, bulletIndent=2)



CELL = ParagraphStyle("Cell", parent=ss["Normal"], fontSize=8.5, leading=11.5,
                      textColor=ESPRESSO)
CELL_B = ParagraphStyle("CellB", parent=CELL, fontName="Helvetica-Bold",
                        textColor=CARAMEL_DARK)
CELL_H = ParagraphStyle("CellH", parent=CELL, fontName="Helvetica-Bold",
                        textColor=CREAM)

def mk_rows(rows):
    out = [[Paragraph(c, CELL_H) for c in rows[0]]]
    for r in rows[1:]:
        out.append([Paragraph(r[0], CELL_B)] + [Paragraph(c, CELL) for c in r[1:]])
    return out

def bullet(text, style=BODY):
    return Paragraph(f"<bullet>&bull;</bullet> {text}",
                     ParagraphStyle("b", parent=style, leftIndent=12,
                                    bulletIndent=0))


def callout(text):
    tbl = Table([[Paragraph(text, BODY)]], colWidths=[6.6 * inch])
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), CREMA),
        ("BOX", (0, 0), (-1, -1), 1, CARAMEL),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 12),
        ("TOPPADDING", (0, 0), (-1, -1), 9),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 9),
        ("ROUNDEDCORNERS", [8, 8, 8, 8]),
    ]))
    return tbl


def shot(name, width):
    p = SHOTS / name
    if not p.exists():
        return Spacer(1, 1)
    img = Image(str(p))
    ratio = img.imageHeight / img.imageWidth
    img.drawWidth = width
    img.drawHeight = width * ratio
    return img


story = []

# ---------------- Page 1: cover / getting in ----------------
story.append(Paragraph("Off a Bean HQ", H1))
story.append(Paragraph("Partner guide &amp; SOP — how we run the buildout",
                       ParagraphStyle("sub", parent=BODY, textColor=SOFT,
                                      fontSize=12, leading=16)))
story.append(Spacer(1, 6))
story.append(HRFlowable(width="100%", thickness=1.5, color=CARAMEL))
story.append(Spacer(1, 10))

story.append(Paragraph(
    "HQ is our shared command center for opening the coffee shop. Everything "
    "lives in one place: the opening roadmap, live retail listings in Wynwood "
    "&amp; Edgewater, our budget, vendor quotes, call recordings, and the "
    "decisions we've locked in. An AI advisor sits across all of it and gives "
    "blunt, Miami-specific guidance whenever you ask.", BODY))
story.append(Spacer(1, 6))

story.append(callout(
    "<b>Getting in (30 seconds)</b><br/>"
    "1. Open <b>https://off-a-bean-hq.vercel.app</b> on your phone or laptop."
    "<br/>"
    "2. Type your <b>first name</b> (it tags what you do) and the passcode: "
    "<b>offabean-8912</b><br/>"
    "3. That's it — you stay logged in for 90 days. "
    "Tip: on iPhone, tap Share → <b>Add to Home Screen</b> so it opens like "
    "an app."))
story.append(Spacer(1, 10))

story.append(Paragraph("The tabs at a glance", H2))
tab_rows = [
    ["Tab", "What it's for", "What you do there"],
    ["Pulse", "State of the business at a glance",
     "Check progress %, money committed, what's blocked"],
    ["Roadmap", "Every task to get us open, in 7 phases",
     "Claim tasks, set status (todo → doing → done / blocked)"],
    ["Site Hunt", "Live retail listings, scanned twice daily",
     "Browse spaces + the advisor's offer guidance; tap a card to open "
     "the listing"],
    ["Calls", "Drop recordings of our calls",
     "Upload audio → get a digest → push action items to the Roadmap"],
    ["Budget", "Planned vs. actual spend",
     "Add line items, fill in actuals as money moves"],
    ["Vendors", "Roasters, GCs, espresso, POS pipeline",
     "Track who we've contacted, quotes, who we picked"],
    ["Decisions", "The calls we've made, on the record",
     "Log decisions so nobody relitigates them later"],
]
tt = Table(mk_rows(tab_rows), colWidths=[0.9 * inch, 2.4 * inch, 3.1 * inch])
tt.setStyle(TableStyle([
    ("BACKGROUND", (0, 0), (-1, 0), ESPRESSO),
    ("TEXTCOLOR", (0, 0), (-1, 0), CREAM),
    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
    ("FONTNAME", (0, 1), (0, -1), "Helvetica-Bold"),
    ("TEXTCOLOR", (0, 1), (0, -1), CARAMEL_DARK),
    ("FONTSIZE", (0, 0), (-1, -1), 8.5),
    ("LEADING", (0, 0), (-1, -1), 11.5),
    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, CREMA]),
    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2d7c6")),
    ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ("LEFTPADDING", (0, 0), (-1, -1), 7),
    ("RIGHTPADDING", (0, 0), (-1, -1), 7),
    ("TOPPADDING", (0, 0), (-1, -1), 5),
    ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
]))
story.append(tt)
story.append(Spacer(1, 8))
story.append(Paragraph(
    "<b>The advisor button appears on every tab.</b> Tap it and it reads "
    "whatever's on that page — the real numbers, tasks, quotes — and gives "
    "its take with concrete next steps. Give it a minute to think.", BODY))
story.append(PageBreak())

# ---------------- Page 2: Site hunt + texts ----------------
story.append(Paragraph("Finding our space (Site Hunt)", H2))
story.append(Paragraph(
    "A scanner checks Crexi and CommercialCafe <b>twice a day (9 AM &amp; "
    "5 PM)</b> for retail-for-lease in Wynwood and Edgewater between "
    "1,500–3,000 sqft. Three things happen automatically:", BODY))
story.append(bullet("<b>New listings get texted to our group chat</b> with "
                    "size, price, and the advisor's verdict."))
story.append(bullet("The <b>Site Hunt tab</b> updates with every active "
                    "listing — photos, ≈monthly rent, and the advisor's "
                    "realistic offer range (good deal / fair / overpriced)."))
story.append(bullet("A public read-only board mirrors it at "
                    "<b>derrekaltr.github.io/Off-a-bean</b> — fine to share, "
                    "no login."))
story.append(Spacer(1, 4))
story.append(Paragraph(
    "<b>SOP — when a listing text lands:</b> open it, and if it looks real, "
    "say so in the chat and log a task on the Roadmap to book a tour. The "
    "advisor's offer range is the starting point for any conversation with "
    "the broker — not gospel, but grounded in the live comps it scans.", BODY))
story.append(Spacer(1, 10))

story.append(Paragraph("Partner calls → to-dos (Calls)", H2))
story.append(Paragraph(
    "Any time we have a partner call, record it (iPhone Voice Memos, Zoom — "
    "anything). Then:", BODY))
for i, s in enumerate([
    "Open <b>Calls</b> → give it a title → pick the file → <b>Upload</b>. "
    "Files up to 500MB are fine.",
    "Wait ~10–20 minutes. The audio is transcribed privately on our own "
    "hardware (it never goes to a transcription service), then the advisor "
    "writes a digest: <b>The gist · Decisions made · Action items · Open "
    "questions</b>.",
    "Open the call, review the digest, and tap <b>→ Roadmap</b> on each "
    "action item worth keeping. They land in the <b>From calls</b> inbox "
    "at the top of the Roadmap with the owner already attached.",
    "No recording? Tap <i>“…or paste a transcript instead”</i> and the digest "
    "runs immediately.",
], 1):
    story.append(Paragraph(f"<b>{i}.</b> {s}", STEP))
story.append(Spacer(1, 6))
story.append(shot("hq_call_detail.png", 2.4 * inch))
story.append(Paragraph("A digested call: decisions, action items, and "
                       "one-tap push to the Roadmap.", MUTED))
story.append(PageBreak())

# ---------------- Page 3: working rhythm / SOP ----------------
story.append(Paragraph("Our working rhythm (the actual SOP)", H2))
rows = [
    ["When", "Who", "What"],
    ["Daily (2 min)", "Everyone",
     "Glance at Pulse. If something's red/blocked and it's yours, unblock it "
     "or say what you need in the group chat."],
    ["When a listing text lands", "First to see it",
     "React in the chat: tour it, pass, or question. Don't let good spaces "
     "sit — Wynwood moves in days."],
    ["After every partner call", "Whoever recorded",
     "Upload the audio to Calls the same day; push the action items."],
    ["When you spend or commit money", "Whoever spent it",
     "Update the Budget line's actual $ and flip it to committed/paid. "
     "Pulse's 'Committed' number is only as honest as this."],
    ["When you talk to a vendor", "Whoever talked",
     "Update their stage + quote in Vendors. Add new ones as you find them."],
    ["When we make a call on anything", "Anyone",
     "Log it in Decisions with a line of context. Future-us will thank you."],
    ["Weekly partner sync", "All",
     "Open Pulse, tap Ask the advisor, read its take together, then walk "
     "the Roadmap's 'doing' and 'blocked' lists."],
]
t2 = Table(mk_rows(rows), colWidths=[1.5 * inch, 1.1 * inch, 3.8 * inch])
t2.setStyle(TableStyle([
    ("BACKGROUND", (0, 0), (-1, 0), ESPRESSO),
    ("TEXTCOLOR", (0, 0), (-1, 0), CREAM),
    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
    ("FONTNAME", (0, 1), (0, -1), "Helvetica-Bold"),
    ("TEXTCOLOR", (0, 1), (0, -1), CARAMEL_DARK),
    ("FONTSIZE", (0, 0), (-1, -1), 8.5),
    ("LEADING", (0, 0), (-1, -1), 11.5),
    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, CREMA]),
    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2d7c6")),
    ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ("LEFTPADDING", (0, 0), (-1, -1), 7),
    ("RIGHTPADDING", (0, 0), (-1, -1), 7),
    ("TOPPADDING", (0, 0), (-1, -1), 5),
    ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
]))
story.append(t2)
story.append(Spacer(1, 12))

story.append(Paragraph("FAQ", H2))
faqs = [
    ("A call says “digest pending” or “waiting for transcription”.",
     "Normal — transcription runs every 10 minutes on our machine. If it's "
     "been over an hour, tell Derrek."),
    ("Can I edit a task's phase or title?",
     "Not yet — delete and re-add it (x on the row). Status, owner and due "
     "date are set when you add it."),
    ("Is this stuff private?",
     "HQ needs the passcode — don't share it outside the partner group. The "
     "GitHub listings board is public but read-only and contains only "
     "listings. Call audio lives at an unguessable private link."),
    ("The advisor seems wrong.",
     "It argues from the data on the page. If a number it used is stale "
     "(budget actuals, vendor quotes), fix the data and ask again. It's "
     "guidance, not an appraisal."),
    ("Something's broken.",
     "Text Derrek — the scanner, transcriber, and site all have logs."),
]
for q, a in faqs:
    story.append(Paragraph(f"<b>{q}</b>", H3))
    story.append(Paragraph(a, BODY))

story.append(Spacer(1, 14))
story.append(HRFlowable(width="100%", thickness=1, color=CARAMEL))
story.append(Spacer(1, 4))
story.append(Paragraph(
    "Off a Bean · HQ: off-a-bean-hq.vercel.app · passcode in this doc · "
    "listings board: derrekaltr.github.io/Off-a-bean", MUTED))

doc = SimpleDocTemplate(
    str(OUT), pagesize=letter,
    leftMargin=0.8 * inch, rightMargin=0.8 * inch,
    topMargin=0.7 * inch, bottomMargin=0.7 * inch,
    title="Off a Bean HQ — Partner Guide",
    author="Off a Bean",
)
doc.build(story)
print(f"wrote {OUT}")
