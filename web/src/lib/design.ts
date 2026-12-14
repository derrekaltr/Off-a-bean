import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { desc, eq, gt, isNotNull, and } from "drizzle-orm";
import { db } from "@/db";
import { advisorNotes, designBoards, designIdeas } from "@/db/schema";
import { latestAdvice } from "@/lib/advisor";

const MODEL = process.env.ADVISOR_MODEL ?? "claude-opus-5-5";

const SHOP_BRIEF = `"Off a Bean" is a specialty coffee shop opening in Miami's
Wynwood/Edgewater (~1,500-3,000 sqft, counter + seating). Interior direction:
TOKYO CITY energy, not traditional or rural Japan. Think jazz kissa and
Shōwa-era Tokyo coffee counters, listening-bar intimacy, dense layered
back-bar shelving, dark wood with chrome and glass, a disciplined hit of
neon or backlit signage, yokocho-alley glow, modern Tokyo café minimalism. Skip
countryside-craft clichés (noren, irori, thatch, tea-house tropes) unless the
piece reads unmistakably urban. A few EXTREMELY unique, noticeable statement
decorations that people photograph and remember the shop by. Lighting carries
the vibe: warm, layered, ~2700K base with a controlled neon or cool accent —
never a grid of downlights. Budget-conscious buildout; Miami humidity and
foot traffic are real constraints.`;

export const BOARD_ZONES = [
  { key: "entry", title: "Entry & Facade" },
  { key: "counter", title: "Counter / Bar" },
  { key: "seating", title: "Seating" },
  { key: "walls", title: "Walls & Statement Pieces" },
  { key: "lighting", title: "Lighting Plan" },
  { key: "palette", title: "Palette" },
  { key: "materials", title: "Materials" },
] as const;

export type BoardZone = {
  key: string;
  title: string;
  md: string;
  ideaIds: string[];
};

// ---------- Taste engine ----------

function ideaLine(x: typeof designIdeas.$inferSelect): string {
  const bits = [`[${x.category}] ${x.title}`];
  if (x.tags) bits.push(x.tags);
  if (x.feedback) bits.push(`"${x.feedback}"${x.votedBy ? ` — ${x.votedBy}` : ""}`);
  return "- " + bits.join(" — ");
}

/** Vote history formatted for prompts: approved (uploads flagged strongest),
 *  rejected with every piece of feedback kept. */
async function buildTasteContext(): Promise<string> {
  const all = await db
    .select()
    .from(designIdeas)
    .orderBy(desc(designIdeas.votedAt));
  const approved = all.filter((x) => x.status === "approved");
  const rejected = all.filter((x) => x.status === "rejected");
  const uploads = approved.filter((x) => x.source === "upload");
  const otherApproved = approved.filter((x) => x.source !== "upload");
  const rejectedFb = rejected.filter((x) => x.feedback);
  const rejectedNoFb = rejected.filter((x) => !x.feedback).slice(0, 40);

  const parts: string[] = [];
  if (uploads.length) {
    parts.push(
      "UPLOADED BY PARTNERS (strongest positive signals — they went out of " +
        "their way to add these):\n" +
        uploads.map((x) => ideaLine(x) + (x.description ? ` — ${x.description}` : "")).join("\n"),
    );
  }
  parts.push(
    `APPROVED (positive signals, ${otherApproved.length}):\n` +
      (otherApproved.slice(0, 40).map(ideaLine).join("\n") || "(none yet)"),
  );
  parts.push(
    `REJECTED (avoid, ${rejected.length}):\n` +
      ([...rejectedFb, ...rejectedNoFb].map(ideaLine).join("\n") || "(none yet)"),
  );
  const profile = await latestAdvice("design-taste");
  if (profile) {
    parts.push(`CURRENT TASTE PROFILE (rewrite it, don't just echo it):\n${profile.body}`);
  }
  return parts.join("\n\n");
}

const TASTE_SYSTEM = `${SHOP_BRIEF}

You are the shop's interior-design curator. Rewrite the partners' taste
profile from scratch using the vote history below. Output markdown with
exactly these sections: **Core aesthetic** (2-3 sentences), **Japan
calibration** (how literal vs. subtle, based on evidence), **Lighting
direction**, **Materials & palette**, **Loves** (specific, cite the approved
items that prove each point), **Hard nos** (cite rejections and their
feedback), **Open questions** (what the next batch of ideas should test).
250-400 words total. Derive only from evidence in the history; when votes
conflict, trust the most recent vote and the most specific feedback.`;

/** Rebuild the prose taste profile from the full vote history and store it
 *  as a new advisorNotes row under scope "design-taste". */
export async function rebuildTasteProfile(): Promise<string> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("Taste profile needs ANTHROPIC_API_KEY in the environment.");
  }
  const client = new Anthropic();
  const resp = await client.messages.create({
    model: MODEL,
    max_tokens: 2048,
    system: TASTE_SYSTEM,
    output_config: { effort: "medium" },
    messages: [{ role: "user", content: await buildTasteContext() }],
  });
  if (resp.stop_reason === "refusal") {
    throw new Error("Taste profile rebuild was declined — try again.");
  }
  const body = resp.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
  if (body) {
    await db.insert(advisorNotes).values({ scope: "design-taste", body });
  }
  return body;
}

/** Votes newer than the current profile. The latest design-taste note's
 *  timestamp doubles as the rebuild-debounce state. */
export async function votesSinceProfile(): Promise<number> {
  const profile = await latestAdvice("design-taste");
  const rows = await db
    .select({ id: designIdeas.id })
    .from(designIdeas)
    .where(
      profile
        ? and(isNotNull(designIdeas.votedAt), gt(designIdeas.votedAt, profile.createdAt))
        : isNotNull(designIdeas.votedAt),
    );
  return rows.length;
}

/** Rebuild only when votes have landed since the last profile. */
export async function rebuildTasteIfStale(): Promise<void> {
  if ((await votesSinceProfile()) > 0) await rebuildTasteProfile();
}

// ---------- Idea research (two-pass, same shape as beans.ts) ----------

const SEARCH_SYSTEM = `${SHOP_BRIEF}

You are the shop's interior-design scout. Use web search to find 8-12 real,
specific interior ideas the partners could actually buy or commission:
lighting fixtures, statement decor pieces, furniture, materials/finishes,
and palette references. Rules:
- every idea needs a real source URL (product page, maker page, project
  page, or article showing the exact thing) — search for the actual page
- mix categories, with at least 2-3 lighting ideas per batch
- favor the EXTREMELY unique and photographable over safe catalog filler
- honor the TASTE PROFILE below; never resurface anything in the REJECTED
  or ALREADY-SEEN lists, nor anything that obviously matches a "hard no"
- realistic for a cafe buildout: note rough price when findable, skip
  museum-piece prices

For each idea write a dossier section with: name, category (lighting |
decor | furniture | material | palette), what it is, who makes/sells it and
where, rough price if found, why it fits this shop's Japan-hint direction
and the partners' taste, and the exact source URL. If a page you read
clearly centered on one photo and you saw a direct image URL, note that URL
too — but only if you actually saw one. Only include facts you found.`;

const EXTRACT_SYSTEM = `Extract the interior design ideas from this research
dossier into the schema. Rules: only include ideas that have a real source
URL in the dossier; why_it_fits_md is 1-3 sentences of markdown (no
headers); tags is a short comma-separated list of aesthetic descriptors
(e.g. "washi, sculptural, warm glow"); fold any price found into the
description; image_url must be a URL that appeared verbatim in the dossier
and is clearly a direct image (ends in an image extension or an obvious
image CDN path), otherwise "". Never invent URLs or any fact not in the
dossier (use "" for unknown text fields).`;

function extractSchema() {
  return {
    type: "json_schema" as const,
    schema: {
      type: "object",
      properties: {
        ideas: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              category: {
                type: "string",
                enum: ["lighting", "decor", "furniture", "material", "palette"],
              },
              description: { type: "string" },
              why_it_fits_md: { type: "string" },
              tags: { type: "string" },
              source_url: { type: "string" },
              image_url: { type: "string" },
            },
            required: [
              "title", "category", "description", "why_it_fits_md",
              "tags", "source_url", "image_url",
            ],
            additionalProperties: false,
          },
        },
      },
      required: ["ideas"],
      additionalProperties: false,
    },
  };
}

type ExtractedIdea = {
  title: string;
  category: string;
  description: string;
  why_it_fits_md: string;
  tags: string;
  source_url: string;
  image_url: string;
};

/** Pass 1: web-search scouting. Returns the free-text dossier plus every
 *  search-result URL seen (citations can't be combined with structured
 *  output, hence the second extraction pass). */
async function searchPass(
  client: Anthropic,
  context: string,
): Promise<{ dossier: string; sources: { url: string; title: string }[] }> {
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: context }];
  const sources: { url: string; title: string }[] = [];
  let dossier = "";

  // Server tools can pause a long turn; resend with assistant content appended.
  for (let turn = 0; turn < 6; turn++) {
    const resp = await client.messages.create({
      model: MODEL,
      max_tokens: 8192,
      system: SEARCH_SYSTEM,
      output_config: { effort: "medium" },
      tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 12 }],
      messages,
    });
    if (resp.stop_reason === "refusal") {
      throw new Error("Design scouting was declined — try again.");
    }
    for (const block of resp.content) {
      if (block.type === "web_search_tool_result" && Array.isArray(block.content)) {
        for (const r of block.content) {
          if (r.type === "web_search_result") {
            sources.push({ url: r.url, title: r.title });
          }
        }
      }
    }
    dossier = resp.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim();
    if (resp.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: resp.content });
  }
  if (!dossier) throw new Error("Design scouting came back empty.");
  return { dossier, sources };
}

/** Pass 2: structured extraction from the dossier (no tools). */
async function extractPass(
  client: Anthropic,
  dossier: string,
): Promise<ExtractedIdea[]> {
  const resp = await client.messages.create({
    model: MODEL,
    max_tokens: 8192,
    system: EXTRACT_SYSTEM,
    output_config: { format: extractSchema(), effort: "medium" },
    messages: [{ role: "user", content: `DOSSIER:\n${dossier}` }],
  });
  if (resp.stop_reason === "refusal") {
    throw new Error("Design extraction was declined — try again.");
  }
  const raw = JSON.parse(
    resp.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join(""),
  ) as { ideas: ExtractedIdea[] };
  return raw.ideas;
}

const titleKey = (title: string) => title.trim().toLowerCase();
const urlKey = (url: string) =>
  url.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/+$/, "").split("?")[0];

/** Best-effort og:image / twitter:image from an idea's source page.
 *  Many hosts block scrapes or hotlinking — never throws, "" on any miss. */
async function fetchOgImage(pageUrl: string): Promise<string> {
  try {
    const resp = await fetch(pageUrl, {
      signal: AbortSignal.timeout(5000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; OffABeanBot/1.0)" },
    });
    if (!resp.ok || !resp.body) return "";
    const reader = resp.body.getReader();
    let html = "";
    while (html.length < 200_000) {
      const { done, value } = await reader.read();
      if (done) break;
      html += new TextDecoder().decode(value);
    }
    reader.cancel().catch(() => {});
    const m = html.match(
      /<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)(?::src)?["'][^>]*content=["']([^"']+)["']/i,
    ) ?? html.match(
      /<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["'](?:og:image|twitter:image)(?::src)?["']/i,
    );
    if (!m) return "";
    const resolved = new URL(m[1], pageUrl).toString();
    return resolved.startsWith("https:") ? resolved : "";
  } catch {
    return "";
  }
}

/** Scout new decoration/lighting/furniture candidates with web search and
 *  insert the ones we haven't seen. Returns the inserted titles. */
export async function researchDesignIdeas(): Promise<string[]> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("Design scouting needs ANTHROPIC_API_KEY in the environment.");
  }
  const deadline = Date.now() + 240_000; // stay inside the 300s route cap
  await rebuildTasteIfStale().catch(() => {}); // scout with fresh taste, best-effort

  const existing = await db
    .select({
      title: designIdeas.title,
      sourceUrl: designIdeas.sourceUrl,
      status: designIdeas.status,
      feedback: designIdeas.feedback,
      category: designIdeas.category,
    })
    .from(designIdeas);
  const seenTitles = new Set(existing.map((x) => titleKey(x.title)));
  const seenUrls = new Set(
    existing.map((x) => urlKey(x.sourceUrl ?? "")).filter(Boolean),
  );

  const profile = await latestAdvice("design-taste");
  const rejectedLines = existing
    .filter((x) => x.status === "rejected")
    .slice(0, 60)
    .map((x) => `- [${x.category}] ${x.title}${x.feedback ? ` ("${x.feedback}")` : ""}`);
  const context = [
    "Scout this batch of interior design ideas for the shop.",
    `TASTE PROFILE:\n${profile?.body ?? "(none yet — first batch: cast a wide, adventurous net across the Japan-hint direction so the partners' votes can teach you.)"}`,
    `REJECTED (avoid anything like these):\n${rejectedLines.join("\n") || "(none yet)"}`,
    `ALREADY-SEEN (do NOT include these):\n${existing.slice(0, 80).map((x) => `- ${x.title}`).join("\n") || "(none yet)"}`,
  ].join("\n\n");

  const client = new Anthropic();
  const { dossier, sources } = await searchPass(client, context);
  const extracted = await extractPass(client, dossier);

  const added: string[] = [];
  for (const idea of extracted) {
    if (!idea.title || !idea.source_url) continue;
    const tKey = titleKey(idea.title);
    const uKey = urlKey(idea.source_url);
    if (seenTitles.has(tKey) || seenUrls.has(uKey)) continue;
    seenTitles.add(tKey);
    seenUrls.add(uKey);
    const imageUrl = idea.image_url || (await fetchOgImage(idea.source_url));
    await db.insert(designIdeas).values({
      title: idea.title,
      category: idea.category,
      description: idea.description,
      whyItFits: idea.why_it_fits_md,
      tags: idea.tags,
      sourceUrl: idea.source_url,
      imageUrl,
      status: "candidate",
      source: "ai",
      research: {
        sources: sources.slice(0, 20),
        foundAt: new Date().toISOString(),
        model: MODEL,
      },
    });
    added.push(idea.title);
  }

  // Ideas whose source pages gave no usable photo get an AI visualization
  // of the piece styled in the shop. Best-effort within the time budget.
  const { visualizeMissing } = await import("@/lib/design-images");
  await visualizeMissing(12, deadline).catch(() => {});

  return added;
}

// ---------- Concept board ----------

const BOARD_SYSTEM = `${SHOP_BRIEF}

You are drafting the living interior concept document for the shop. Write it
as a designer's brief a contractor and the partners can act on: concrete
fixtures, finishes, placements and quantities — not vibes-only prose. Ground
every recommendation in the taste profile and the approved items; when an
approved item belongs in a zone, include its id in that zone's idea_ids and
reference it by name in the text. Note open decisions per zone. The summary
is one tight paragraph stating the overall concept. This document plus the
approved photos IS the design board — no renders, no AI-image talk.`;

function boardSchema() {
  return {
    type: "json_schema" as const,
    schema: {
      type: "object",
      properties: {
        summary: { type: "string" },
        zones: {
          type: "array",
          items: {
            type: "object",
            properties: {
              key: {
                type: "string",
                enum: BOARD_ZONES.map((z) => z.key),
              },
              title: { type: "string" },
              md: { type: "string" },
              idea_ids: { type: "array", items: { type: "string" } },
            },
            required: ["key", "title", "md", "idea_ids"],
            additionalProperties: false,
          },
        },
      },
      required: ["summary", "zones"],
      additionalProperties: false,
    },
  };
}

/** Regenerate the concept board from the taste profile + approved ideas.
 *  Keeps every prior version; writes zone keys back onto attached ideas. */
export async function generateDesignBoard(generatedBy = ""): Promise<void> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("The concept board needs ANTHROPIC_API_KEY in the environment.");
  }
  await rebuildTasteIfStale().catch(() => {});

  const [approved, profile, prev] = await Promise.all([
    db.select().from(designIdeas).where(eq(designIdeas.status, "approved")),
    latestAdvice("design-taste"),
    db.select().from(designBoards).orderBy(desc(designBoards.version)).limit(1),
  ]);

  const approvedLines = approved.map(
    (x) =>
      `[${x.id}] (${x.category}) ${x.title} — ${x.description || "no description"}` +
      (x.feedback ? ` — partner feedback: "${x.feedback}"` : ""),
  );
  const context = [
    `TASTE PROFILE:\n${profile?.body ?? "(none yet)"}`,
    `APPROVED ITEMS (reference by id in idea_ids):\n${approvedLines.join("\n") || "(none yet)"}`,
    `ZONES (cover every one, in this order):\n${BOARD_ZONES.map((z) => `- ${z.key}: ${z.title}`).join("\n")}`,
    prev[0]
      ? `PREVIOUS DRAFT (evolve it — don't reset decisions that still match the approved items):\n${prev[0].body}`
      : "",
  ].filter(Boolean).join("\n\n");

  const client = new Anthropic();
  const resp = await client.messages.create({
    model: MODEL,
    max_tokens: 8192,
    system: BOARD_SYSTEM,
    output_config: { format: boardSchema(), effort: "medium" },
    messages: [{ role: "user", content: context }],
  });
  if (resp.stop_reason === "refusal") {
    throw new Error("Board generation was declined — try again.");
  }
  const raw = JSON.parse(
    resp.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join(""),
  ) as { summary: string; zones: { key: string; title: string; md: string; idea_ids: string[] }[] };

  const validIds = new Set(approved.map((x) => x.id));
  const zones: BoardZone[] = raw.zones.map((z) => ({
    key: z.key,
    title: z.title,
    md: z.md,
    ideaIds: z.idea_ids.filter((id) => validIds.has(id)), // drop hallucinated ids
  }));
  const body = zones.map((z) => `## ${z.title}\n\n${z.md}`).join("\n\n");
  const version = (prev[0]?.version ?? 0) + 1;

  await db.insert(designBoards).values({
    version,
    summary: raw.summary,
    body,
    zones,
    generatedBy,
    model: MODEL,
  });
  // Group the approved gallery by zone (neon-http: sequential updates).
  for (const z of zones) {
    for (const id of z.ideaIds) {
      await db
        .update(designIdeas)
        .set({ zone: z.key, updatedAt: new Date() })
        .where(eq(designIdeas.id, id));
    }
  }
}
