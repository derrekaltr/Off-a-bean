import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import {
  brainItems, budgetItems, decisions, tasks, vendors,
} from "@/db/schema";

const MODEL = process.env.ADVISOR_MODEL ?? "claude-opus-5-5";

export type Proposal = {
  type: "add_task" | "add_budget_item" | "add_vendor" | "log_decision" | "note";
  payload: Record<string, string | number>;
  rationale: string;
  applied?: boolean;
};

const SYSTEM = `You are the operating brain of "Off a Bean", a startup
coffee shop being built in Miami's Wynwood/Edgewater. A partner dumped a
document into the knowledge base and told you what it is. Your job:
1. Write a tight markdown summary of what this document means FOR THIS
   BUSINESS (not a generic abstract) - key numbers, commitments, dates,
   risks. Under 200 words.
2. Propose concrete updates to the ops platform based on it. Only propose
   things the document clearly supports, and skip anything that already
   exists in the current platform state you're given. Types:
   - add_task: payload {title, phase(one of: inbox|formation|location|
     permits|buildout|equipment|people|launch), owner?, due?(YYYY-MM-DD),
     notes?}
   - add_budget_item: payload {label, category(one of: deposits|buildout|
     equipment|fees|opening|working_capital), planned(number)}
   - add_vendor: payload {name, type(roaster|espresso|contractor|architect|
     pos|furniture|signage|other), stage?(researching|contacted|quoted|
     selected|passed), quote?(number), contact?, notes?}
   - log_decision: payload {title, decision, context?}
   - note: payload {text} - an important fact with no CRUD action
Each proposal needs a one-sentence rationale. 0 proposals is fine when the
document doesn't warrant changes. Never invent numbers not in the document.`;

function schema() {
  return {
    type: "json_schema" as const,
    schema: {
      type: "object",
      properties: {
        summary: { type: "string" },
        proposals: {
          type: "array",
          items: {
            type: "object",
            properties: {
              type: {
                type: "string",
                enum: ["add_task", "add_budget_item", "add_vendor",
                       "log_decision", "note"],
              },
              payload_json: {
                type: "string",
                description:
                  "JSON object string with only the fields for the type, " +
                  'e.g. {"title":"...","phase":"permits"} or ' +
                  '{"label":"...","category":"fees","planned":1200}',
              },
              rationale: { type: "string" },
            },
            required: ["type", "payload_json", "rationale"],
            additionalProperties: false,
          },
        },
      },
      required: ["summary", "proposals"],
      additionalProperties: false,
    },
  };
}

async function platformState(): Promise<string> {
  const [t, b, v, d] = await Promise.all([
    db.select().from(tasks),
    db.select().from(budgetItems),
    db.select().from(vendors),
    db.select().from(decisions),
  ]);
  return [
    "CURRENT TASKS:\n" + t.map((x) => `- [${x.status}] (${x.phase}) ${x.title}`).join("\n"),
    "CURRENT BUDGET LINES:\n" + b.map((x) => `- ${x.category}/${x.label}: planned $${x.planned}`).join("\n"),
    "CURRENT VENDORS:\n" + v.map((x) => `- ${x.name} (${x.type}) [${x.stage}]`).join("\n"),
    "CURRENT DECISIONS:\n" + d.map((x) => `- ${x.title}: ${x.decision}`).join("\n"),
  ].join("\n\n");
}

export async function processBrainItem(id: string): Promise<void> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("Needs ANTHROPIC_API_KEY in Vercel env vars.");
  }
  const [item] = await db
    .select().from(brainItems).where(eq(brainItems.id, id)).limit(1);
  if (!item || !item.extractedText) throw new Error("Nothing extracted to process.");

  const client = new Anthropic();
  const resp = await client.messages.create({
    model: MODEL,
    max_tokens: 8192,
    system: SYSTEM,
    output_config: { format: schema(), effort: "medium" },
    messages: [{
      role: "user",
      content:
        `${await platformState()}\n\n---\n` +
        `DOCUMENT TITLE: ${item.title}\n` +
        `PARTNER'S DESCRIPTION OF IT: ${item.description || "(none given)"}\n` +
        `DOCUMENT CONTENT:\n${item.extractedText.slice(0, 120_000)}`,
    }],
  });
  if (resp.stop_reason === "refusal") throw new Error("Processing was declined - try again.");
  const raw = JSON.parse(
    resp.content.filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text).join(""),
  ) as {
    summary: string;
    proposals: { type: Proposal["type"]; payload_json: string; rationale: string }[];
  };
  const proposals: Proposal[] = raw.proposals.flatMap((p) => {
    try {
      return [{
        type: p.type,
        payload: JSON.parse(p.payload_json),
        rationale: p.rationale,
        applied: false,
      }];
    } catch {
      return []; // drop a proposal whose payload didn't parse
    }
  });

  await db.update(brainItems).set({
    summary: raw.summary,
    proposals,
    status: "processed",
    error: "",
    updatedAt: new Date(),
  }).where(eq(brainItems.id, id));
}

/** Condensed knowledge for the advisor's context across the whole panel. */
export async function knowledgeContext(): Promise<string> {
  const items = await db
    .select({ title: brainItems.title, summary: brainItems.summary })
    .from(brainItems)
    .where(ne(brainItems.summary, ""))
    .orderBy(desc(brainItems.createdAt))
    .limit(8);
  if (items.length === 0) return "";
  return "\n\nKNOWLEDGE BASE (partner-uploaded docs, newest first):\n" +
    items.map((i) => `### ${i.title}\n${i.summary}`).join("\n");
}
