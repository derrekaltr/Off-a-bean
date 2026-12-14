"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { format, startOfWeek } from "date-fns";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { beans } from "@/db/schema";
import { requirePartner } from "@/lib/session";
import { researchBeans } from "@/lib/beans";
import type { FormState } from "@/lib/hq-actions";

const BEAN_STATUSES = ["candidate", "queued", "featured", "archived", "rejected"];

const beanSchema = z.object({
  name: z.string().min(2),
  roaster: z.string().optional().default(""),
  originCountry: z.string().optional().default(""),
  originRegion: z.string().optional().default(""),
  farm: z.string().optional().default(""),
  variety: z.string().optional().default(""),
  process: z.string().optional().default(""),
  altitude: z.string().optional().default(""),
  tastingNotes: z.string().optional().default(""),
  story: z.string().optional().default(""),
  sourceUrl: z.string().optional().default(""),
  bagSize: z.string().optional().default(""),
  drinkPrice: z.coerce.number().optional(),
  bagPrice: z.coerce.number().optional(),
  wholesaleCost: z.coerce.number().optional(),
});

function parseBean(formData: FormData) {
  const raw = Object.fromEntries(formData) as Record<string, unknown>;
  // Empty number inputs come through as "" — drop them so coercion
  // doesn't turn them into 0 (same trick as createVendor's quote).
  for (const k of ["drinkPrice", "bagPrice", "wholesaleCost"]) {
    if (!raw[k]) delete raw[k];
  }
  return beanSchema.safeParse(raw);
}

export async function createBean(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requirePartner();
  const parsed = parseBean(formData);
  if (!parsed.success) return { error: "A bean needs at least a name." };
  await db.insert(beans).values({
    ...parsed.data,
    status: "queued", // manual adds are already partner-approved
    addedBy: user.name,
  });
  revalidatePath("/beans");
  return {};
}

export async function updateBean(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requirePartner();
  const parsed = parseBean(formData);
  if (!parsed.success) return { error: "A bean needs at least a name." };
  await db
    .update(beans)
    .set({
      ...parsed.data,
      drinkPrice: parsed.data.drinkPrice ?? null,
      bagPrice: parsed.data.bagPrice ?? null,
      wholesaleCost: parsed.data.wholesaleCost ?? null,
      updatedAt: new Date(),
    })
    .where(eq(beans.id, id));
  revalidatePath("/beans");
  revalidatePath(`/beans/${id}`);
  return {};
}

export async function setBeanStatus(id: string, status: string) {
  await requirePartner();
  if (!BEAN_STATUSES.includes(status)) return;
  if (status === "featured") return featureBean(id); // keep the rotation rule
  await db
    .update(beans)
    .set({ status, updatedAt: new Date() })
    .where(eq(beans.id, id));
  revalidatePath("/beans");
  revalidatePath(`/beans/${id}`);
}

/** Make this bean the week's feature: archive the current one, then promote.
 *  (neon-http has no transactions; two sequential updates are fine here.) */
export async function featureBean(id: string) {
  await requirePartner();
  const weekStart = format(
    startOfWeek(new Date(), { weekStartsOn: 1 }),
    "yyyy-MM-dd",
  );
  await db
    .update(beans)
    .set({ status: "archived", updatedAt: new Date() })
    .where(eq(beans.status, "featured"));
  await db
    .update(beans)
    .set({ status: "featured", featuredWeekStart: weekStart, updatedAt: new Date() })
    .where(eq(beans.id, id));
  revalidatePath("/beans");
  revalidatePath(`/beans/${id}`);
}

export async function deleteBean(id: string) {
  await requirePartner();
  await db.delete(beans).where(eq(beans.id, id));
  revalidatePath("/beans");
}

/** "Research now" button: run the weekly research agent on demand. */
export async function researchNow(): Promise<FormState & { started?: boolean }> {
  await requirePartner();
  // Fire-and-forget: the response returns immediately so the partner can
  // leave the page; the research finishes server-side via after() (the
  // function stays alive up to the segment's maxDuration).
  after(async () => {
    try {
      await researchBeans();
      // No revalidatePath here: it's invalid after the response is sent,
      // and /beans re-reads the DB on every visit anyway.
    } catch (e) {
      console.error("bean research (background) failed:", e);
    }
  });
  return { started: true };
}
