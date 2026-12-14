import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { db } from "@/db";
import { beans } from "@/db/schema";

const MODEL = process.env.ADVISOR_MODEL ?? "claude-opus-5-5";

const SEARCH_SYSTEM = `You are the coffee buyer for "Off a Bean", a specialty
coffee shop opening in Miami's Wynwood/Edgewater. Every week you scout 3-5
specialty coffee beans the shop could feature as "this week's bean" - served
as drinks AND resold as retail bags, each with an in-store flyer about the
bean and where customers can buy it themselves.

Use web search to find beans that are:
- currently purchasable online from the roaster (a working product URL is
  required - search for the actual product page, not just an article)
- genuinely interesting: new releases, competition lots, unusual processes
  or varieties, standout origins, great producer stories
- from respected specialty roasters anywhere in the world
- realistic for a cafe to brew and resell: roughly $18-$45 retail bags, not
  $200 stunt lots

Prefer variety across origins and processes within the week's picks. For each
bean, write a dossier section with: bean/lot name, roaster, origin country +
region, farm/producer/cooperative, variety, process, altitude, tasting notes,
retail bag price and size, the exact product URL, and a short producer/farm
story (the kind worth printing on a flyer). Only include facts you found;
write "unknown" for anything you couldn't confirm. Cite the product page URL
in each section.`;

const EXTRACT_SYSTEM = `Extract the coffee beans from this research dossier
into the schema. Rules: only include beans that have a real product URL in
the dossier; story_md is 80-150 words of flyer-ready markdown prose about the
farm/producer/lot (no headers); tasting_notes is a short comma-separated
list; est_bag_price is a number or null - never invent prices or any other
fact not in the dossier (use "" for unknown text fields).`;

function extractSchema() {
  return {
    type: "json_schema" as const,
    schema: {
      type: "object",
      properties: {
        beans: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              roaster: { type: "string" },
              origin_country: { type: "string" },
              origin_region: { type: "string" },
              farm: { type: "string" },
              variety: { type: "string" },
              process: { type: "string" },
              altitude: { type: "string" },
              tasting_notes: { type: "string" },
              story_md: { type: "string" },
              source_url: { type: "string" },
              est_bag_price: { type: ["number", "null"] },
              bag_size: { type: "string" },
            },
            required: [
              "name", "roaster", "origin_country", "origin_region", "farm",
              "variety", "process", "altitude", "tasting_notes", "story_md",
              "source_url", "est_bag_price", "bag_size",
            ],
            additionalProperties: false,
          },
        },
      },
      required: ["beans"],
      additionalProperties: false,
    },
  };
}

type ExtractedBean = {
  name: string;
  roaster: string;
  origin_country: string;
  origin_region: string;
  farm: string;
  variety: string;
  process: string;
  altitude: string;
  tasting_notes: string;
  story_md: string;
  source_url: string;
  est_bag_price: number | null;
  bag_size: string;
};

/** Pass 1: web-search research. Returns the free-text dossier plus every
 *  search-result URL seen (citations can't be combined with structured
 *  output, hence the second extraction pass). */
async function searchPass(
  client: Anthropic,
  exclude: string[],
): Promise<{ dossier: string; sources: { url: string; title: string }[] }> {
  const messages: Anthropic.MessageParam[] = [{
    role: "user",
    content:
      "Scout this week's bean candidates. Beans the shop already has " +
      "(do NOT include these): " +
      (exclude.length ? exclude.join("; ") : "(none yet)"),
  }];
  const sources: { url: string; title: string }[] = [];
  let dossier = "";

  // Server tools can pause a long turn; resend with assistant content appended.
  for (let turn = 0; turn < 6; turn++) {
    const resp = await client.messages.create({
      model: MODEL,
      max_tokens: 8192,
      system: SEARCH_SYSTEM,
      output_config: { effort: "medium" },
      tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 8 }],
      messages,
    });
    if (resp.stop_reason === "refusal") {
      throw new Error("Bean research was declined — try again.");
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
  if (!dossier) throw new Error("Bean research came back empty.");
  return { dossier, sources };
}

/** Pass 2: structured extraction from the dossier (no tools). */
async function extractPass(
  client: Anthropic,
  dossier: string,
): Promise<ExtractedBean[]> {
  const resp = await client.messages.create({
    model: MODEL,
    max_tokens: 8192,
    system: EXTRACT_SYSTEM,
    output_config: { format: extractSchema(), effort: "medium" },
    messages: [{ role: "user", content: `DOSSIER:\n${dossier}` }],
  });
  if (resp.stop_reason === "refusal") {
    throw new Error("Bean extraction was declined — try again.");
  }
  const raw = JSON.parse(
    resp.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join(""),
  ) as { beans: ExtractedBean[] };
  return raw.beans;
}

const keyOf = (name: string, roaster: string) =>
  `${name.trim().toLowerCase()}|${roaster.trim().toLowerCase()}`;

/** Research new bean-of-the-week candidates with web search and insert the
 *  ones we don't already have. Returns the inserted bean names. */
export async function researchBeans(): Promise<string[]> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("Bean research needs ANTHROPIC_API_KEY in the environment.");
  }
  const existing = await db
    .select({ name: beans.name, roaster: beans.roaster })
    .from(beans);
  const seen = new Set(existing.map((b) => keyOf(b.name, b.roaster ?? "")));
  const exclude = existing.map((b) =>
    b.roaster ? `${b.name} — ${b.roaster}` : b.name,
  );

  const client = new Anthropic();
  const { dossier, sources } = await searchPass(client, exclude.slice(0, 80));
  const extracted = await extractPass(client, dossier);

  const added: string[] = [];
  for (const b of extracted) {
    if (!b.name || !b.source_url) continue;
    const key = keyOf(b.name, b.roaster);
    if (seen.has(key)) continue; // already in the catalog or in this batch
    seen.add(key);
    await db.insert(beans).values({
      name: b.name,
      roaster: b.roaster,
      originCountry: b.origin_country,
      originRegion: b.origin_region,
      farm: b.farm,
      variety: b.variety,
      process: b.process,
      altitude: b.altitude,
      tastingNotes: b.tasting_notes,
      story: b.story_md,
      sourceUrl: b.source_url,
      bagPrice: b.est_bag_price,
      bagSize: b.bag_size,
      status: "candidate",
      research: {
        sources: sources.slice(0, 20),
        foundAt: new Date().toISOString(),
        model: MODEL,
      },
    });
    added.push(b.roaster ? `${b.name} (${b.roaster})` : b.name);
  }
  return added;
}
