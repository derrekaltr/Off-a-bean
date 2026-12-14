export const maxDuration = 300; // processing runs Claude after extraction

import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { brainItems } from "@/db/schema";

function authorized(req: NextRequest): boolean {
  const token = process.env.SYNC_TOKEN;
  return !!token && req.headers.get("authorization") === `Bearer ${token}`;
}

/** Mac worker: list brain files waiting for local extraction. */
export async function GET(req: NextRequest) {
  if (!authorized(req))
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const pending = await db
    .select({
      id: brainItems.id,
      title: brainItems.title,
      kind: brainItems.kind,
      fileUrl: brainItems.fileUrl,
    })
    .from(brainItems)
    .where(eq(brainItems.status, "uploaded"));
  return NextResponse.json({ pending });
}

/** Worker posts back: { id, text } or { id, error }. */
export async function POST(req: NextRequest) {
  if (!authorized(req))
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json()) as { id?: string; text?: string; error?: string };
  if (!body.id)
    return NextResponse.json({ error: "id required" }, { status: 400 });

  if (body.text) {
    await db.update(brainItems).set({
      extractedText: body.text,
      status: "extracted",
      error: "",
      updatedAt: new Date(),
    }).where(eq(brainItems.id, body.id));
    try {
      const { processBrainItem } = await import("@/lib/brain");
      await processBrainItem(body.id);
    } catch (e) {
      await db.update(brainItems)
        .set({ error: e instanceof Error ? e.message : "processing failed" })
        .where(eq(brainItems.id, body.id));
    }
  } else {
    await db.update(brainItems).set({
      status: "failed",
      error: body.error ?? "extraction failed",
      updatedAt: new Date(),
    }).where(eq(brainItems.id, body.id));
  }
  return NextResponse.json({ ok: true });
}
