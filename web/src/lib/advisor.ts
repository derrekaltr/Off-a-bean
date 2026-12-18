import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  advisorNotes,
  beans,
  budgetItems,
  contentItems,
  decisions,
  designBoards,
  designIdeas,
  listings,
  tasks,
  vendors,
} from "@/db/schema";

const MODEL = process.env.ADVISOR_MODEL ?? "claude-opus-5-5";

const SYSTEM = `You are the trusted business advisor for "Off a Bean", a
startup coffee shop being opened by a small partner group in Miami's Wynwood
or Edgewater neighborhoods (mid-size, ~1,500-3,000 sqft, counter + seating).
You know Miami CRE, Miami-Dade/Florida permitting (CU, BTR, DBPR food
license, health inspection), coffee shop unit economics (COGS ~25-35%, labor
~30%, occupancy ideally <15% of revenue), buildout realities and vendor
negotiation. Partners read your notes on their phone between site visits:
be direct, specific and short. Use markdown with a few bullets, bold the
headline takeaway, call out risks bluntly, and always end with "**Next:**"
and 1-3 concrete actions. Never pad. This is informal guidance, not legal,
tax or investment advice - no need to say so, they know.`;

async function snapshot(scope: string): Promise<string> {
  const [t, b, v, d, l, c, bn, di, boards] = await Promise.all([
    db.select().from(tasks),
    db.select().from(budgetItems),
    db.select().from(vendors),
    db.select().from(decisions).orderBy(desc(decisions.createdAt)),
    db.select().from(listings).where(eq(listings.active, true)),
    db.select().from(contentItems),
    db.select().from(beans),
    db.select().from(designIdeas).orderBy(desc(designIdeas.votedAt)),
    db.select().from(designBoards).orderBy(desc(designBoards.version)).limit(1),
  ]);

  const taskSummary = `TASKS (${t.length}): ` +
    ["todo", "doing", "done", "blocked"]
      .map((s) => `${s}=${t.filter((x) => x.status === s).length}`)
      .join(", ") +
    "\n" +
    t.map((x) => `- [${x.status}] (${x.phase}) ${x.title}${x.owner ? ` — ${x.owner}` : ""}${x.due ? ` due ${x.due}` : ""}`).join("\n");

  const plannedTotal = b.reduce((s, x) => s + x.planned, 0);
  const actualTotal = b.reduce((s, x) => s + x.actual, 0);
  const budgetSummary = `BUDGET: planned $${plannedTotal.toLocaleString()}, actual/committed $${actualTotal.toLocaleString()}\n` +
    b.map((x) => `- ${x.category}/${x.label}: planned $${x.planned.toLocaleString()}, actual $${x.actual.toLocaleString()} [${x.status}]`).join("\n");

  const vendorSummary = `VENDORS (${v.length}):\n` +
    v.map((x) => `- ${x.name} (${x.type}) [${x.stage}]${x.quote ? ` quote $${x.quote.toLocaleString()}` : ""}${x.notes ? ` — ${x.notes}` : ""}`).join("\n");

  const decisionSummary = `DECISIONS:\n` +
    d.slice(0, 10).map((x) => `- ${x.title}: ${x.decision}`).join("\n");

  const listingSummary = `ACTIVE LISTINGS (${l.length}):\n` +
    l.slice(0, 30).map((x) => {
      const adv = x.advice as { verdict?: string } | null;
      return `- ${x.address} (${x.neighborhood}) ${x.sqftDisplay}, ${x.priceDisplay}${adv?.verdict ? ` [advisor: ${adv.verdict}]` : ""}`;
    }).join("\n");

  const posted = c.filter((x) => x.status === "posted").length;
  const contentSummary =
    `CONTENT CALENDAR (Mikaela: 1.34M IG + 4.1M TikTok, verified): ${c.length} pieces ` +
    `planned over 12 weeks, ${posted} posted.\n` +
    c.filter((x) => x.status !== "posted").slice(0, 12)
      .map((x) => `- wk${x.week} [${x.platform}/${x.status}] ${x.hook}`)
      .join("\n");

  const featured = bn.find((x) => x.status === "featured");
  const beanLine = (x: (typeof bn)[number]) => {
    const margin =
      x.bagPrice != null && x.wholesaleCost != null
        ? ` margin $${(x.bagPrice - x.wholesaleCost).toFixed(2)}/bag`
        : "";
    return `${x.name}${x.roaster ? ` (${x.roaster})` : ""} — ${[x.originCountry, x.process].filter(Boolean).join(", ")}${x.bagPrice != null ? `, bag $${x.bagPrice}` : ""}${x.drinkPrice != null ? `, cup $${x.drinkPrice}` : ""}${margin}`;
  };
  const beanSummary =
    `WEEKLY BEAN PROGRAM (${bn.length} beans; featured weekly, sold as cups + retail bags):\n` +
    `- featured: ${featured ? `${beanLine(featured)} [wk of ${featured.featuredWeekStart}]` : "(none yet)"}\n` +
    bn.filter((x) => x.status === "candidate").slice(0, 8)
      .map((x) => `- candidate: ${beanLine(x)}`).join("\n") +
    "\n" +
    bn.filter((x) => x.status === "queued").slice(0, 8)
      .map((x) => `- queued: ${beanLine(x)}`).join("\n");

  const designLine = (x: (typeof di)[number]) =>
    `- ${x.status}: [${x.category}] ${x.title}${x.feedback ? ` ("${x.feedback}")` : ""}`;
  const board = boards[0];
  const designSummary =
    `INTERIOR DESIGN PROGRAM (${di.length} ideas: ` +
    ["candidate", "approved", "rejected"]
      .map((s) => `${s}=${di.filter((x) => x.status === s).length}`)
      .join(", ") +
    `; concept board ${board ? `v${board.version} (${board.createdAt.toISOString().slice(0, 10)}): ${board.summary}` : "not drafted yet"})\n` +
    di.filter((x) => x.status === "approved").slice(0, 5).map(designLine).join("\n") +
    "\n" +
    di.filter((x) => x.status === "rejected").slice(0, 3).map(designLine).join("\n");

  const { knowledgeContext } = await import("@/lib/brain");
  const knowledge = await knowledgeContext();
  const all = [taskSummary, budgetSummary, vendorSummary, decisionSummary,
               contentSummary, beanSummary, designSummary,
               listingSummary + knowledge];
  const focus: Record<string, string> = {
    pulse: "Give the partners a state-of-the-business pulse: where the buildout really stands, the one thing most at risk of slipping, and whether spending is on track.",
    roadmap: "Review the roadmap: what's mis-sequenced, what's missing for a Miami coffee shop opening, what should be in flight right now.",
    budget: "Review the budget: unrealistic lines, missing cost categories, where actuals are drifting from plan.",
    vendors: "Review the vendor pipeline: gaps (what they haven't started sourcing), quote reasonableness, negotiation angles.",
    decisions: "Review recent decisions and flag second-order consequences or anything that should be revisited.",
    beans: "Review the weekly bean program: is the featured bean priced right for Wynwood (cup price vs wholesale cost, bag margin), which candidate or queued bean deserves next week and why, and what the rotation is missing (origins, processes, price points). Flag any candidate that looks like hype over substance.",
    design: "Review the interior design program: is the taste profile converging or contradictory, which approved pieces clash with each other or threaten the buildout budget (cross-check the budget's buildout lines), what the concept board is missing per zone — especially the lighting plan — and whether the direction is holding Tokyo-city energy (jazz kissa, neon accents, urban density) without drifting into traditional/rural Japan clichés or generic industrial. Suggest what the next idea batch should test.",
    content: "Review Mikaela's content calendar against where the buildout actually stands: which planned pieces are now shootable (or stale), what real moments coming up this week deserve coverage, pacing vs the 12-week arc, and bilingual/Miami angles being missed. Mikaela has 1.3M IG followers + TikTok; the storyline is 'building my first coffee shop in Miami'.",
  };
  return `${all.join("\n\n")}\n\n---\n${focus[scope] ?? focus.pulse}`;
}

export async function generateAdvice(scope: string): Promise<string> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error(
      "Advisor needs ANTHROPIC_API_KEY set in the environment (Vercel → Settings → Environment Variables).",
    );
  }
  const client = new Anthropic();
  const resp = await client.messages.create({
    model: MODEL,
    max_tokens: 2048,
    system: SYSTEM,
    output_config: { effort: "medium" },
    messages: [{ role: "user", content: await snapshot(scope) }],
  });
  if (resp.stop_reason === "refusal") {
    throw new Error("Advisor declined to answer — try again.");
  }
  const body = resp.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
  if (body) {
    await db.insert(advisorNotes).values({ scope, body });
  }
  return body;
}

const WEEKLY_SYSTEM = `You write the Monday-morning text message to the
three partners building "Off a Bean" (startup coffee shop, Wynwood/
Edgewater Miami). You are their blunt, sharp advisor. You get the full
platform state (roadmap, budget, vendors, decisions, live site listings,
knowledge base). Write a PLAIN TEXT message (no markdown, no asterisks,
no headers) that reads like a text from a trusted operator. Structure:
one opening line on where the business really stands; then 3-5 short
lines each starting with an emoji (📍 sites, ✅ progress, 💸 money,
⚠️ risks/blocked, 👉 this week's one priority). Name names when a task
has an owner. Keep the WHOLE message under 900 characters. End with the
👉 line - the single most important thing to do this week.`;

/** Monday-morning partner text. Stored under scope "weekly". */
export async function generateWeeklyText(): Promise<string> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY not set.");
  }
  const client = new Anthropic();
  const resp = await client.messages.create({
    model: MODEL,
    // The text itself is <900 chars, but reasoning shares this budget —
    // at 1024 the model could spend it all thinking and return no text
    // (the silent empty digest of 2026-12-14).
    max_tokens: 4096,
    system: WEEKLY_SYSTEM,
    output_config: { effort: "medium" },
    messages: [{ role: "user", content: await snapshot("pulse") }],
  });
  if (resp.stop_reason === "refusal") throw new Error("Weekly text declined.");
  const body = resp.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
  if (body) await db.insert(advisorNotes).values({ scope: "weekly", body });
  return body;
}

export async function latestAdvice(scope: string) {
  const rows = await db
    .select()
    .from(advisorNotes)
    .where(eq(advisorNotes.scope, scope))
    .orderBy(desc(advisorNotes.createdAt))
    .limit(1);
  return rows[0] ?? null;
}
