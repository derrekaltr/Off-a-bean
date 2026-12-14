import "server-only";
import { generateImage, generateText } from "ai";
import { put } from "@vercel/blob";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { designIdeas, type DesignIdea } from "@/db/schema";

/** Image model via Vercel AI Gateway. On Vercel deployments the gateway
 *  authenticates with the project's OIDC token automatically; locally it
 *  needs AI_GATEWAY_API_KEY (or a fresh `vercel env pull`). Image models
 *  are NOT on the gateway free tier — the account needs a small credit
 *  top-up (Vercel → AI Gateway → Buy credits; ~$0.03/render on default). */
const IMAGE_MODEL =
  process.env.DESIGN_IMAGE_MODEL ?? "google/gemini-nano-banana-2.1";

/** Google's image models are multimodal LLMs (generateText → result.files);
 *  bfl/… and other dedicated image models use the image-generation API. */
const isLanguageImageModel = (model: string) => model.startsWith("google/");

function friendly(e: unknown): Error {
  const msg = e instanceof Error ? e.message : String(e);
  if (msg.includes("Free tier")) {
    return new Error(
      "Image generation needs Vercel AI Gateway credits — a one-time $5 " +
        "top-up covers ~150 renders (Vercel dashboard → AI Gateway → Buy credits).",
    );
  }
  return e instanceof Error ? e : new Error(msg);
}

type IdeaForRender = Pick<DesignIdea, "id" | "title" | "category" | "description">;

function renderPrompt(idea: IdeaForRender): string {
  return (
    `Photorealistic interior photograph of a specialty coffee shop detail: ` +
    `${idea.title}. ${idea.description || ""} ` +
    `Show this ${idea.category} installed and styled in a Tokyo-city style ` +
    `coffee shop — jazz-kissa warmth, dark wood with chrome and glass, dense ` +
    `layered shelving, soft ~2700K lighting with a subtle neon accent glow. ` +
    `The ${idea.category} is the clear focal point, seen the way a customer ` +
    `would see it. No people, no readable text, no logos, no watermark.`
  );
}

/** Generate an in-context visualization for one idea, store it in Blob and
 *  save the URL on the row (flagged imageIsAi). Returns the Blob URL. */
export async function generateIdeaImage(idea: IdeaForRender): Promise<string> {
  let file: { mediaType: string; uint8Array: Uint8Array } | undefined;
  try {
    if (isLanguageImageModel(IMAGE_MODEL)) {
      const result = await generateText({
        model: IMAGE_MODEL,
        prompt: renderPrompt(idea),
      });
      file = result.files.find((f) => f.mediaType.startsWith("image/"));
    } else {
      const result = await generateImage({
        model: IMAGE_MODEL,
        prompt: renderPrompt(idea),
      });
      file = result.image;
    }
  } catch (e) {
    throw friendly(e);
  }
  if (!file) throw new Error("The image model returned no image.");
  const ext = file.mediaType.split("/")[1]?.split(";")[0] || "png";
  const blob = await put(`design/renders/${idea.id}.${ext}`, Buffer.from(file.uint8Array), {
    access: "public",
    contentType: file.mediaType,
    addRandomSuffix: true,
  });
  await db
    .update(designIdeas)
    .set({ imageUrl: blob.url, imageIsAi: true, updatedAt: new Date() })
    .where(eq(designIdeas.id, idea.id));
  return blob.url;
}

/** Visualize every idea without an image, newest first, within a budget.
 *  Best-effort: one failed render never stops the rest. Returns how many
 *  images were generated. */
export async function visualizeMissing(
  limit = 8,
  deadline = Date.now() + 220_000,
): Promise<number> {
  const missing = await db
    .select({
      id: designIdeas.id,
      title: designIdeas.title,
      category: designIdeas.category,
      description: designIdeas.description,
    })
    .from(designIdeas)
    .where(eq(designIdeas.imageUrl, ""));
  let done = 0;
  for (const idea of missing.slice(0, limit)) {
    if (Date.now() > deadline) break;
    try {
      await generateIdeaImage(idea);
      done++;
    } catch (e) {
      console.error(`design render failed for "${idea.title}":`, e);
    }
  }
  return done;
}
