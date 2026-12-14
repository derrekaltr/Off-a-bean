"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  brainItems, budgetItems, decisions, tasks, vendors,
} from "@/db/schema";
import { processBrainItem, type Proposal } from "@/lib/brain";
import { requirePartner } from "@/lib/session";
import type { FormState } from "@/lib/hq-actions";

function kindFromName(name: string): string {
  const ext = (name.split(".").pop() ?? "").toLowerCase();
  if (["m4a", "mp3", "wav", "aac", "ogg", "mp4", "flac"].includes(ext)) return "audio";
  if (ext === "pdf") return "pdf";
  if (["doc", "docx", "rtf", "pages", "txt", "md"].includes(ext)) return "doc";
  if (["xls", "xlsx", "csv", "numbers"].includes(ext)) return "sheet";
  return "doc";
}

/** Register a file the browser uploaded to Blob; the Mac extracts it. */
export async function registerBrainFile(
  title: string,
  description: string,
  fileUrl: string,
  fileName: string,
) {
  const user = await requirePartner();
  await db.insert(brainItems).values({
    title: title || fileName,
    description,
    kind: kindFromName(fileName),
    fileUrl,
    uploadedBy: user.name,
    status: "uploaded",
  });
  revalidatePath("/brain");
}

/** Paste text/research directly — processed immediately. */
export async function createBrainText(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requirePartner();
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const text = String(formData.get("text") ?? "").trim();
  if (!title || text.length < 20)
    return { error: "Give it a title and paste the actual content." };
  const [item] = await db.insert(brainItems).values({
    title, description, kind: "text",
    extractedText: text,
    uploadedBy: user.name,
    status: "extracted",
  }).returning();
  revalidatePath("/brain");
  try {
    await processBrainItem(item.id);
  } catch (e) {
    await db.update(brainItems)
      .set({ error: e instanceof Error ? e.message : "processing failed" })
      .where(eq(brainItems.id, item.id));
  }
  revalidatePath("/brain");
  return {};
}

export async function retryProcess(id: string): Promise<FormState> {
  await requirePartner();
  try {
    await processBrainItem(id);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "processing failed";
    await db.update(brainItems).set({ error: msg }).where(eq(brainItems.id, id));
    revalidatePath("/brain");
    return { error: msg };
  }
  revalidatePath("/brain");
  return {};
}

export async function deleteBrainItem(id: string) {
  await requirePartner();
  await db.delete(brainItems).where(eq(brainItems.id, id));
  revalidatePath("/brain");
}

/** Apply one proposal (by index) from a brain item. */
export async function applyProposal(id: string, index: number): Promise<FormState> {
  const user = await requirePartner();
  const [item] = await db
    .select().from(brainItems).where(eq(brainItems.id, id)).limit(1);
  const proposals = (item?.proposals ?? []) as Proposal[];
  const p = proposals[index];
  if (!p || p.applied) return { error: "Already applied or missing." };
  const pay = p.payload as Record<string, string | number | undefined>;
  const s = (k: string) => (pay[k] != null ? String(pay[k]) : "");
  const n = (k: string) => (pay[k] != null ? Number(pay[k]) : undefined);

  try {
    if (p.type === "add_task") {
      await db.insert(tasks).values({
        title: s("title"), phase: s("phase") || "inbox",
        owner: s("owner"), due: s("due"), notes: s("notes"),
        sort: Date.now() % 1000000,
      });
    } else if (p.type === "add_budget_item") {
      await db.insert(budgetItems).values({
        label: s("label"), category: s("category") || "fees",
        planned: n("planned") ?? 0,
      });
    } else if (p.type === "add_vendor") {
      await db.insert(vendors).values({
        name: s("name"), type: s("type") || "other",
        stage: s("stage") || "researching", quote: n("quote"),
        contact: s("contact"), notes: s("notes"),
      });
    } else if (p.type === "log_decision") {
      await db.insert(decisions).values({
        title: s("title"), decision: s("decision"),
        context: s("context"), decidedBy: user.name,
      });
    } // "note" has no CRUD action — marking applied just acknowledges it.
  } catch (e) {
    return { error: e instanceof Error ? e.message : "apply failed" };
  }

  proposals[index] = { ...p, applied: true };
  await db.update(brainItems)
    .set({ proposals, updatedAt: new Date() })
    .where(eq(brainItems.id, id));
  for (const path of ["/", "/roadmap", "/budget", "/vendors", "/decisions", "/brain"])
    revalidatePath(path);
  return {};
}
