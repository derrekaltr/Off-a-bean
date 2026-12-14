export const maxDuration = 300; // Claude calls can run past the default timeout

import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { recordings } from "@/db/schema";

function authorized(req: NextRequest): boolean {
  const token = process.env.SYNC_TOKEN;
  return !!token && req.headers.get("authorization") === `Bearer ${token}`;
}

/** Mac transcriber worker: list recordings waiting for transcription. */
export async function GET(req: NextRequest) {
  if (!authorized(req))
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const pending = await db
    .select({
      id: recordings.id,
      title: recordings.title,
      audioUrl: recordings.audioUrl,
    })
    .from(recordings)
    .where(eq(recordings.status, "uploaded"));
  return NextResponse.json({ pending });
}

/** Worker posts results: { id, transcript } or { id, error }. */
export async function POST(req: NextRequest) {
  if (!authorized(req))
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json()) as {
    id?: string;
    transcript?: string;
    error?: string;
  };
  if (!body.id)
    return NextResponse.json({ error: "id required" }, { status: 400 });

  if (body.transcript) {
    await db
      .update(recordings)
      .set({
        transcript: body.transcript,
        status: "transcribed",
        error: "",
        updatedAt: new Date(),
      })
      .where(eq(recordings.id, body.id));
    // Digest immediately if the key is configured; otherwise leave it
    // "transcribed" and the Calls page offers a retry button.
    try {
      const { digestRecording } = await import("@/lib/digest");
      await digestRecording(body.id);
    } catch (e) {
      await db
        .update(recordings)
        .set({ error: e instanceof Error ? e.message : "digest failed" })
        .where(eq(recordings.id, body.id));
    }
  } else {
    await db
      .update(recordings)
      .set({
        status: "failed",
        error: body.error ?? "transcription failed",
        updatedAt: new Date(),
      })
      .where(eq(recordings.id, body.id));
  }
  return NextResponse.json({ ok: true });
}
