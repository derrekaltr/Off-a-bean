export const maxDuration = 300; // the weekly digest runs Claude

import { NextRequest, NextResponse } from "next/server";
import { generateWeeklyText } from "@/lib/advisor";

/** Mac weekly job: POST with the sync token -> { text } to send via iMessage. */
export async function POST(req: NextRequest) {
  const token = process.env.SYNC_TOKEN;
  if (!token || req.headers.get("authorization") !== `Bearer ${token}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const text = await generateWeeklyText();
    return NextResponse.json({ text });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "failed" },
      { status: 500 },
    );
  }
}
