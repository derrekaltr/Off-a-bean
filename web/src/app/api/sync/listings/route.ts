import { NextRequest, NextResponse } from "next/server";
import { eq, notInArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { listings } from "@/db/schema";

const listingSchema = z.object({
  dedupe_key: z.string().min(1),
  source: z.string(),
  title: z.string().default(""),
  address: z.string().default(""),
  neighborhood: z.string().default(""),
  street: z.string().default(""),
  sqft_min: z.number().nullable().default(null),
  sqft_max: z.number().nullable().default(null),
  rate_psf_yr: z.number().nullable().default(null),
  price_display: z.string().default(""),
  sqft_display: z.string().default(""),
  monthly: z.number().nullable().default(null),
  url: z.string().default(""),
  photo_url: z.string().default(""),
  advice: z.unknown().nullable().default(null),
  first_seen: z.number(), // unix seconds
  last_seen: z.number(),
});

const bodySchema = z.object({ listings: z.array(listingSchema) });

export async function POST(req: NextRequest) {
  const auth = req.headers.get("authorization") ?? "";
  const token = process.env.SYNC_TOKEN;
  if (!token || auth !== `Bearer ${token}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "bad payload", details: parsed.error.issues.slice(0, 3) },
      { status: 400 },
    );
  }
  const incoming = parsed.data.listings;
  for (const l of incoming) {
    const values = {
      source: l.source,
      title: l.title,
      address: l.address,
      neighborhood: l.neighborhood,
      street: l.street,
      sqftMin: l.sqft_min,
      sqftMax: l.sqft_max,
      ratePsfYr: l.rate_psf_yr,
      priceDisplay: l.price_display,
      sqftDisplay: l.sqft_display,
      monthly: l.monthly,
      url: l.url,
      photoUrl: l.photo_url,
      advice: l.advice ?? null,
      active: true,
      firstSeen: new Date(l.first_seen * 1000),
      lastSeen: new Date(l.last_seen * 1000),
    };
    const { firstSeen, ...updateValues } = values;
    await db
      .insert(listings)
      .values({ dedupeKey: l.dedupe_key, firstSeen, ...updateValues })
      .onConflictDoUpdate({
        target: listings.dedupeKey,
        set: updateValues, // keep the original firstSeen on updates
      });
  }
  // Anything the scanner no longer reports is inactive.
  const keys = incoming.map((l) => l.dedupe_key);
  if (keys.length > 0) {
    await db
      .update(listings)
      .set({ active: false })
      .where(notInArray(listings.dedupeKey, keys));
  }
  return NextResponse.json({ ok: true, count: incoming.length });
}

export async function GET(req: NextRequest) {
  // Health check (no data): confirms the route is deployed.
  void req;
  const count = (await db.select({ k: listings.dedupeKey }).from(listings))
    .length;
  return NextResponse.json({ ok: true, listings: count });
}
