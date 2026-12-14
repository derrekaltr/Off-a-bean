"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { budgetItems, decisions, tasks, vendors } from "@/db/schema";
import { requirePartner } from "@/lib/session";
import { generateAdvice } from "@/lib/advisor";

export interface FormState {
  error?: string;
}

// ---------- Roadmap ----------

const taskSchema = z.object({
  title: z.string().min(2),
  phase: z.string().min(2),
  owner: z.string().optional().default(""),
  due: z.string().optional().default(""),
});

export async function createTask(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePartner();
  const parsed = taskSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Give the task a title and a phase." };
  await db.insert(tasks).values({ ...parsed.data, sort: Date.now() % 1000000 });
  revalidatePath("/roadmap");
  revalidatePath("/");
  return {};
}

export async function setTaskStatus(id: string, status: string) {
  await requirePartner();
  if (!["todo", "doing", "done", "blocked"].includes(status)) return;
  await db
    .update(tasks)
    .set({ status, updatedAt: new Date() })
    .where(eq(tasks.id, id));
  revalidatePath("/roadmap");
  revalidatePath("/");
}

export async function deleteTask(id: string) {
  await requirePartner();
  await db.delete(tasks).where(eq(tasks.id, id));
  revalidatePath("/roadmap");
  revalidatePath("/");
}

// ---------- Budget ----------

const budgetSchema = z.object({
  category: z.string().min(2),
  label: z.string().min(2),
  planned: z.coerce.number().min(0),
});

export async function createBudgetItem(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePartner();
  const parsed = budgetSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Category, label and a planned amount." };
  await db.insert(budgetItems).values(parsed.data);
  revalidatePath("/budget");
  revalidatePath("/");
  return {};
}

export async function updateBudgetItem(
  id: string,
  actual: number,
  status: string,
) {
  await requirePartner();
  if (!["estimate", "committed", "paid"].includes(status)) return;
  await db
    .update(budgetItems)
    .set({ actual: isNaN(actual) ? 0 : actual, status })
    .where(eq(budgetItems.id, id));
  revalidatePath("/budget");
  revalidatePath("/");
}

export async function deleteBudgetItem(id: string) {
  await requirePartner();
  await db.delete(budgetItems).where(eq(budgetItems.id, id));
  revalidatePath("/budget");
  revalidatePath("/");
}

// ---------- Vendors ----------

const vendorSchema = z.object({
  name: z.string().min(2),
  type: z.string().min(2),
  contact: z.string().optional().default(""),
  url: z.string().optional().default(""),
  quote: z.coerce.number().optional(),
  notes: z.string().optional().default(""),
});

export async function createVendor(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePartner();
  const raw = Object.fromEntries(formData);
  if (!raw.quote) delete (raw as Record<string, unknown>).quote;
  const parsed = vendorSchema.safeParse(raw);
  if (!parsed.success) return { error: "Vendor needs at least a name and type." };
  await db.insert(vendors).values(parsed.data);
  revalidatePath("/vendors");
  return {};
}

export async function setVendorStage(id: string, stage: string) {
  await requirePartner();
  if (!["researching", "contacted", "quoted", "selected", "passed"].includes(stage))
    return;
  await db.update(vendors).set({ stage }).where(eq(vendors.id, id));
  revalidatePath("/vendors");
}

export async function deleteVendor(id: string) {
  await requirePartner();
  await db.delete(vendors).where(eq(vendors.id, id));
  revalidatePath("/vendors");
}

// ---------- Decisions ----------

const decisionSchema = z.object({
  title: z.string().min(2),
  decision: z.string().min(2),
  context: z.string().optional().default(""),
  links: z.string().optional().default(""),
});

export async function createDecision(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requirePartner();
  const parsed = decisionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Title and the decision itself." };
  await db.insert(decisions).values({ ...parsed.data, decidedBy: user.name });
  revalidatePath("/decisions");
  return {};
}

export async function deleteDecision(id: string) {
  await requirePartner();
  await db.delete(decisions).where(eq(decisions.id, id));
  revalidatePath("/decisions");
}

// ---------- Content calendar ----------

const contentSchema = z.object({
  hook: z.string().min(3),
  platform: z.string().min(2),
  week: z.coerce.number().min(1).max(12),
  concept: z.string().optional().default(""),
});

export async function createContentItem(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePartner();
  const parsed = contentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Hook, platform and a week (1-12)." };
  const { contentItems } = await import("@/db/schema");
  await db.insert(contentItems).values({
    ...parsed.data,
    sort: Date.now() % 1000000,
  });
  revalidatePath("/content");
  return {};
}

export async function setContentStatus(id: string, status: string) {
  await requirePartner();
  if (!["idea", "scripted", "shot", "posted"].includes(status)) return;
  const { contentItems } = await import("@/db/schema");
  await db.update(contentItems).set({ status }).where(eq(contentItems.id, id));
  revalidatePath("/content");
}

export async function deleteContentItem(id: string) {
  await requirePartner();
  const { contentItems } = await import("@/db/schema");
  await db.delete(contentItems).where(eq(contentItems.id, id));
  revalidatePath("/content");
}

// ---------- Advisor ----------

export async function askAdvisor(scope: string): Promise<FormState> {
  await requirePartner();
  try {
    await generateAdvice(scope);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Advisor failed." };
  }
  revalidatePath("/");
  revalidatePath(`/${scope === "pulse" ? "" : scope}`);
  return {};
}
