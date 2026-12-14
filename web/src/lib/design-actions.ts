"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { designIdeas } from "@/db/schema";
import { requirePartner } from "@/lib/session";
import {
  generateDesignBoard,
  rebuildTasteProfile,
  researchDesignIdeas,
  votesSinceProfile,
} from "@/lib/design";
import type { FormState } from "@/lib/hq-actions";

const CATEGORIES = ["lighting", "decor", "furniture", "material", "palette"];

/** Taste rebuild rule: feedback votes and uploads rebuild immediately
 *  (high-information); feedback-less votes rebuild once 3 have piled up
 *  since the last profile. Never lets a profile failure fail the vote. */
async function maybeRebuildTaste(highSignal: boolean) {
  try {
    if (highSignal || (await votesSinceProfile()) >= 3) {
      await rebuildTasteProfile();
    }
  } catch {
    // profile rebuild is best-effort; the vote already landed
  }
}

export async function voteDesignIdea(
  id: string,
  status: string,
  feedback: string,
): Promise<FormState> {
  const user = await requirePartner();
  if (!["approved", "rejected"].includes(status)) return { error: "Bad status." };
  await db
    .update(designIdeas)
    .set({
      status,
      feedback: feedback.trim(),
      votedBy: user.name,
      votedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(designIdeas.id, id));
  await maybeRebuildTaste(Boolean(feedback.trim()));
  revalidatePath("/design");
  return {};
}

/** Mood upload: a partner-added inspiration photo. Counts as the strongest
 *  positive taste signal, so it lands directly in the approved gallery. */
export async function registerMoodUpload(
  title: string,
  note: string,
  imageUrl: string,
): Promise<FormState> {
  const user = await requirePartner();
  if (!imageUrl) return { error: "Upload didn't return a file URL." };
  await db.insert(designIdeas).values({
    title: title.trim() || "Inspiration photo",
    description: note.trim(),
    feedback: note.trim(),
    imageUrl,
    status: "approved",
    source: "upload",
    votedBy: user.name,
    votedAt: new Date(),
  });
  await maybeRebuildTaste(true);
  revalidatePath("/design");
  return {};
}

const ideaSchema = z.object({
  title: z.string().min(2),
  category: z.string().refine((c) => CATEGORIES.includes(c)),
  description: z.string().optional().default(""),
  sourceUrl: z.string().optional().default(""),
  imageUrl: z.string().optional().default(""),
});

/** Manual add: lands as a candidate so it still passes through a vote
 *  (that vote is the taste signal). */
export async function createDesignIdea(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePartner();
  const parsed = ideaSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "An idea needs at least a title and category." };
  await db.insert(designIdeas).values({
    ...parsed.data,
    status: "candidate",
    source: "manual",
  });
  revalidatePath("/design");
  return {};
}

export async function deleteDesignIdea(id: string) {
  await requirePartner();
  await db.delete(designIdeas).where(eq(designIdeas.id, id));
  revalidatePath("/design");
}

/** "Find more ideas" button: run the scouting agent on demand. */
export async function findMoreIdeas(): Promise<FormState & { added?: string[] }> {
  await requirePartner();
  try {
    const added = await researchDesignIdeas();
    revalidatePath("/design");
    return { added };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Scouting failed." };
  }
}

export async function regenerateBoard(): Promise<FormState> {
  const user = await requirePartner();
  try {
    await generateDesignBoard(user.name);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Board generation failed." };
  }
  revalidatePath("/design");
  return {};
}

export async function rebuildTasteNow(): Promise<FormState> {
  await requirePartner();
  try {
    await rebuildTasteProfile();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Rebuild failed." };
  }
  revalidatePath("/design");
  return {};
}
