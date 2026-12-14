#!/usr/bin/env python3
"""Partner SOP PDF for Off a Bean HQ — step-by-step with real mobile
screenshots (captured from production into .context/sop/).

Output: .context/Off-a-Bean-HQ-Partner-Guide.pdf (contains the passcode;
.context/ is gitignored).
"""
import pathlib

from PIL import Image as PILImage
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    HRFlowable, Image, KeepTogether, PageBreak, Paragraph,
    SimpleDocTemplate, Spacer, Table, TableStyle,
)

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / ".context" / "Off-a-Bean-HQ-Partner-Guide.pdf"
SOP = ROOT / ".context" / "sop"

ESPRESSO = colors.HexColor("#2b2118")
CARAMEL = colors.HexColor("#8b5a2b")
CARAMEL_DARK = colors.HexColor("#6e4418")
CREAM = colors.HexColor("#faf6f0")
CREMA = colors.HexColor("#f6efe4")
SOFT = colors.HexColor("#6f6050")
BORDER = colors.HexColor("#e2d7c6")

ss = getSampleStyleSheet()
H1 = ParagraphStyle("H1", parent=ss["Title"], textColor=ESPRESSO,
                    fontSize=25, leading=30, alignment=0, spaceAfter=2)
FLOW = ParagraphStyle("Flow", parent=ss["Heading1"], textColor=CREAM,
                      fontSize=13, leading=17, backColor=ESPRESSO,
                      borderPadding=(7, 10, 7, 10), spaceBefore=16,
                      spaceAfter=8)
BODY = ParagraphStyle("Body", parent=ss["Normal"], textColor=ESPRESSO,
                      fontSize=10, leading=14.5, spaceAfter=4)
STEPTXT = ParagraphStyle("StepTxt", parent=BODY, fontSize=10.5, leading=15)
MUTED = ParagraphStyle("Muted", parent=BODY, textColor=SOFT, fontSize=8.5,
                       leading=12)


MAX_H = 4.6 * inch


def img_flowable(name: str, width: float) -> Image:
    path = SOP / name
    with PILImage.open(path) as im:
        w, h = im.size
    pic = Image(str(path))
    pic.drawWidth = width
    pic.drawHeight = width * h / w
    if pic.drawHeight > MAX_H:  # cap tall shots so they always fit a page
        pic.drawWidth *= MAX_H / pic.drawHeight
        pic.drawHeight = MAX_H
    return pic


def _aspect(name: str) -> float:
    with PILImage.open(SOP / name) as im:
        return im.size[0] / im.size[1]


def step(n: int, text: str, shot: str | None, wide: bool = False):
    """A numbered step. Tall phone shots sit beside the text; wide element
    crops go underneath it, full width."""
    num = Paragraph(
        f'<font color="#8b5a2b"><b>{n}</b></font>',
        ParagraphStyle("n", parent=ss["Normal"], fontSize=17, leading=19))
    txt = Paragraph(text, STEPTXT)
    if shot is not None and wide and _aspect(shot) < 1.2:
        wide = False  # actually a tall screenshot — put it beside the text
    if shot is None:
        t = Table([[num, txt]], colWidths=[0.42 * inch, 6.1 * inch])
    elif wide:
        pic = img_flowable(shot, 4.9 * inch)
        t = Table([[num, txt], ["", pic]],
                  colWidths=[0.42 * inch, 6.1 * inch])
    else:
        pic = img_flowable(shot, 2.05 * inch)
        t = Table([[num, txt, pic]],
                  colWidths=[0.42 * inch, 3.95 * inch, 2.15 * inch])
    t.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LINEBELOW", (0, -1), (-1, -1), 0.5, BORDER),
        ("TOPPADDING", (0, 0), (-1, 0), 7),
        ("BOTTOMPADDING", (0, -1), (-1, -1), 9),
        ("LEFTPADDING", (0, 0), (0, -1), 0),
    ]))
    return t


def flow(title: str) -> Paragraph:
    return Paragraph(title, FLOW)


story = []

# ---------- cover ----------
story.append(Paragraph("Off a Bean HQ", H1))
story.append(Paragraph(
    "Partner SOP — every flow, step by step, exactly as it looks on your "
    "phone.", ParagraphStyle("sub", parent=BODY, textColor=SOFT,
                             fontSize=11.5, leading=15)))
story.append(Spacer(1, 4))
story.append(HRFlowable(width="100%", thickness=1.5, color=CARAMEL))
story.append(Spacer(1, 6))
story.append(Paragraph(
    "<b>HQ:</b> https://off-a-bean-hq.vercel.app &nbsp;·&nbsp; "
    "<b>Passcode:</b> offabean-8912 &nbsp;·&nbsp; keep both inside the "
    "partner group.", BODY))

# ---------- SOP 1: log in ----------
story.append(flow("SOP 1 — Get in (first time: 30 seconds)"))
story.append(step(1,
    "Open <b>off-a-bean-hq.vercel.app</b> in Safari or Chrome on your "
    "phone. You'll land on this screen.", "01-login.png"))
story.append(step(2,
    "Type your <b>first name</b> and the passcode <b>offabean-8912</b>, "
    "then tap <b>Enter HQ</b>. You stay signed in for 90 days. "
    "<i>Tip: tap Share → Add to Home Screen so it opens like an app.</i>",
    "02-login-filled.png"))

# ---------- SOP 2: pulse ----------
story.append(flow("SOP 2 — Daily glance at Pulse (2 minutes)"))
story.append(step(1,
    "The home tab is <b>Pulse</b>. Read the four tiles top to bottom: "
    "buildout %, money committed, active listings, and anything "
    "<b>blocked</b>. If a blocked task is yours, unblock it or say what "
    "you need in the group chat.", "03-pulse.png"))
story.append(step(2,
    "Tap <b>Ask the advisor</b> whenever you want a fresh read. It looks "
    "at the real numbers on the page and answers in about a minute with "
    "concrete next steps. We read its take together at the weekly sync.",
    "04-advisor-card.png", wide=True))

story.append(PageBreak())

# ---------- SOP 3: roadmap ----------
story.append(flow("SOP 3 — Work the Roadmap"))
story.append(step(1,
    "Open <b>Roadmap</b>. Tasks are grouped into the 7 phases of opening "
    "(formation → launch). To add one: type it, pick the phase, put your "
    "name as owner, set a due date, tap <b>Add</b>.",
    "05-roadmap-add.png", wide=True))
story.append(step(2,
    "When you start or finish a task, change its status with the "
    "dropdown on the row: <b>todo → doing → done</b>. Stuck on someone "
    "else? Set it to <b>blocked</b> — it shows up on everyone's Pulse.",
    "06-task-row.png", wide=True))

# ---------- SOP 4: site hunt ----------
story.append(flow("SOP 4 — When a listing text hits the group chat"))
story.append(step(1,
    "A scanner checks Crexi + CommercialCafe at <b>9 AM and 5 PM</b> for "
    "Wynwood/Edgewater retail, 1,500–3,000 sqft. New finds get texted to "
    "the chat and appear in <b>Site Hunt</b>.", None))
story.append(step(2,
    "Each card shows size, asking rate, ≈monthly rent, and the "
    "<b>advisor's verdict with a realistic offer range</b>. Tap anywhere "
    "on the card to open the full listing with photos and the broker's "
    "contact.", "07-listing-card.png"))
story.append(step(3,
    "If it's worth a look: say so in the chat and add a task on the "
    "Roadmap (e.g. “Tour 2125 Biscayne”) with an owner. Good "
    "Wynwood spaces go in days — don't sit on them.", None))

story.append(PageBreak())

# ---------- SOP 5: calls ----------
story.append(flow("SOP 5 — After every partner call: drop the audio in the Brain"))
story.append(step(1,
    "Record the call (iPhone Voice Memos, Zoom — anything). Same day, "
    "open <b>Calls</b>, give it a title, pick the file, tap "
    "<b>Upload</b>. Up to 500MB. No recording? Use <i>“…or paste a "
    "transcript instead”</i> below the form.",
    "08-call-upload.png", wide=True))
story.append(step(2,
    "Wait ~10–20 min. It transcribes privately on our own machine, then "
    "the advisor writes a digest. The call turns green "
    "(<b>digested</b>) in the list — tap it.", "08-brain-page.png"))
story.append(step(3,
    "Open the item: you get a <b>\u201cwhat this means for us\u201d</b> "
    "summary and <b>proposed updates</b> (tasks, budget lines, vendors, "
    "decisions). The full transcript sits underneath.",
    "10-call-digest.png"))
story.append(step(4,
    "Under <b>Push to roadmap</b>, tap <b>→ Roadmap</b> on every action "
    "item worth keeping. The button flips to <b>✓ Added</b>. Owners in "
    "parentheses (e.g. “(Mike)”) carry over automatically.",
    "12-push-added.png", wide=True))
story.append(step(5,
    "Pushed items land at the top of the Roadmap in <b>From calls</b>. "
    "At the next sync we sort them into real phases, set dates, and "
    "work them like any other task.", "13-inbox.png", wide=True))

story.append(PageBreak())

# ---------- SOP 6: budget ----------
story.append(flow("SOP 6 — The moment you spend or commit money"))
story.append(step(1,
    "Open <b>Budget</b>, find the line (or add one: label, category, "
    "planned $). Vendors &amp; quotes live at the bottom of this same tab.",
    None))
story.append(step(2,
    "Type what it actually cost in <b>actual $</b> and flip the "
    "dropdown: <b>estimate → committed</b> (signed/ordered) <b>→ paid</b> "
    "(money left the account). It saves when you tap away. Pulse's "
    "“Committed” number is only as honest as this.",
    "14-budget-row.png", wide=True))

# ---------- SOP 7: vendors ----------
story.append(flow("SOP 7 — Every vendor conversation gets logged (Budget tab)"))
story.append(step(1,
    "Talked to a roaster, GC, espresso rep, POS vendor? Open "
    "<b>Budget → Vendors &amp; quotes</b>, add them (name, type, quote if you got one), and "
    "keep their stage current with the dropdown: <b>researching → "
    "contacted → quoted → selected / passed</b>.",
    "15-vendor-row.png", wide=True))

# ---------- SOP 8: decisions ----------
story.append(flow("SOP 8 — Lock in decisions on Pulse"))
story.append(step(1,
    "Whenever we make a real call (concept, budget cap, neighborhood, "
    "vendor pick), log it in <b>Decisions</b>: title, one line of what "
    "we decided, links if there are docs. Your name and the date attach "
    "automatically.", "16-decision-form.png", wide=True))

story.append(Spacer(1, 10))
story.append(Paragraph("If something breaks or looks stuck", FLOW))
story.append(Paragraph(
    "A call stuck on “waiting for transcription” for over an "
    "hour, a tab erroring, no listing texts for days — text Derrek. "
    "Everything has logs. The advisor's notes are guidance from live "
    "data, not an appraisal; if a number it quotes looks stale, fix the "
    "data and ask it again.", BODY))
story.append(Spacer(1, 8))
story.append(HRFlowable(width="100%", thickness=1, color=CARAMEL))
story.append(Spacer(1, 3))
story.append(Paragraph(
    "Off a Bean · HQ: off-a-bean-hq.vercel.app · public listings board: "
    "derrekaltr.github.io/Off-a-bean", MUTED))

doc = SimpleDocTemplate(
    str(OUT), pagesize=letter,
    leftMargin=0.75 * inch, rightMargin=0.75 * inch,
    topMargin=0.65 * inch, bottomMargin=0.65 * inch,
    title="Off a Bean HQ — Partner SOP",
    author="Off a Bean",
)
doc.build(story)
print(f"wrote {OUT}")
