"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { recordings, tasks } from "@/db/schema";
import { digestRecording } from "@/lib/digest";
import { requirePartner } from "@/lib/session";
import type { FormState } from "@/lib/hq-actions";

/** Register an audio file that the browser already uploaded to Blob. */
export async function registerRecording(title: string, audioUrl: string) {
  const user = await requirePartner();
  await db.insert(recordings).values({
    title: title || "Partner call",
    audioUrl,
    uploadedBy: user.name,
    status: "uploaded",
  });
  revalidatePath("/calls");
}

/** Paste-a-transcript path (no audio). */
export async function createPastedTranscript(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requirePartner();
  const title = String(formData.get("title") ?? "").trim();
  const transcript = String(formData.get("transcript") ?? "").trim();
  if (!title || transcript.length < 40)
    return { error: "Give it a title and paste the actual transcript." };
  const [rec] = await db
    .insert(recordings)
    .values({
      title,
      transcript,
      uploadedBy: user.name,
      status: "transcribed",
    })
    .returning();
  revalidatePath("/calls");
  try {
    await digestRecording(rec.id);
  } catch (e) {
    await db
      .update(recordings)
      .set({ error: e instanceof Error ? e.message : "digest failed" })
      .where(eq(recordings.id, rec.id));
  }
  revalidatePath("/calls");
  return {};
}

export async function retryDigest(id: string): Promise<FormState> {
  await requirePartner();
  try {
    await digestRecording(id);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "digest failed";
    await db
      .update(recordings)
      .set({ error: msg })
      .where(eq(recordings.id, id));
    revalidatePath("/calls");
    return { error: msg };
  }
  revalidatePath("/calls");
  return {};
}

export async function deleteRecording(id: string) {
  await requirePartner();
  await db.delete(recordings).where(eq(recordings.id, id));
  revalidatePath("/calls");
}

/** Promote one action item into the roadmap inbox. */
export async function promoteActionItem(text: string, owner: string) {
  await requirePartner();
  const m = text.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  await db.insert(tasks).values({
    title: m ? m[1].trim() : text,
    owner: m ? m[2].trim() : owner,
    phase: "inbox",
    sort: Date.now() % 1000000,
  });
  revalidatePath("/roadmap");
  revalidatePath("/");
}
