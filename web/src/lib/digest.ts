import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { recordings } from "@/db/schema";

const MODEL = process.env.ADVISOR_MODEL ?? "claude-opus-5-5";

const SYSTEM = `You digest partner call recordings for "Off a Bean", a
startup coffee shop being built in Miami's Wynwood/Edgewater. You receive a
raw transcript (possibly messy, no speaker labels). Produce EXACTLY these
markdown sections, nothing before or after:

## The gist
2-4 sentences on what the call was about and where things landed.

## Decisions made
Bullet list of clear decisions. If none, write "None."

## Action items
One "- [ ] " line per concrete follow-up, phrased as a task starting with a
verb, with the owner's name in parentheses at the end when the transcript
makes it clear who took it. These become roadmap tasks verbatim, so keep
each under 15 words.

## Open questions
Bullets for things raised but not settled. If none, write "None."`;

export async function digestRecording(id: string): Promise<void> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error(
      "Digest needs ANTHROPIC_API_KEY set in Vercel env vars (same key as the advisor).",
    );
  }
  const [rec] = await db
    .select()
    .from(recordings)
    .where(eq(recordings.id, id))
    .limit(1);
  if (!rec || !rec.transcript) throw new Error("No transcript to digest.");

  const client = new Anthropic();
  const resp = await client.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: SYSTEM,
    output_config: { effort: "medium" },
    messages: [
      {
        role: "user",
        content: `Call title: ${rec.title}\n\nTranscript:\n${rec.transcript.slice(0, 150_000)}`,
      },
    ],
  });
  if (resp.stop_reason === "refusal") throw new Error("Digest was declined — try again.");
  const body = resp.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
  await db
    .update(recordings)
    .set({ digest: body, status: "digested", error: "", updatedAt: new Date() })
    .where(eq(recordings.id, id));
}

/** Pull "- [ ] ..." lines out of a digest's Action items section. */
export function extractActionItems(digest: string): string[] {
  const out: string[] = [];
  for (const line of digest.split("\n")) {
    const m = line.match(/^\s*[-*]\s*\[[ x]?\]\s*(.+)$/i);
    if (m) out.push(m[1].trim());
  }
  return out;
}
