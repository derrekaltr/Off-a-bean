import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { streets } from "@/db/schema";

const streetSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  brief: z.string().default(""),
  profile: z.unknown().nullable().default(null),
});

export async function POST(req: NextRequest) {
  const token = process.env.SYNC_TOKEN;
  if (!token || req.headers.get("authorization") !== `Bearer ${token}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const parsed = z
    .object({ streets: z.array(streetSchema) })
    .safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "bad payload" }, { status: 400 });
  }
  for (const s of parsed.data.streets) {
    const values = {
      label: s.label,
      profile: s.profile ?? null,
      updatedAt: new Date(),
    };
    await db
      .insert(streets)
      .values({ key: s.key, brief: s.brief, ...values })
      .onConflictDoUpdate({
        target: streets.key,
        // keep the previous brief if this push didn't include one
        set: s.brief ? { brief: s.brief, ...values } : values,
      });
  }
  return NextResponse.json({ ok: true, count: parsed.data.streets.length });
}
