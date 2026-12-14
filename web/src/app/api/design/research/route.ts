export const maxDuration = 300; // web search + Claude can run long

import { NextRequest, NextResponse } from "next/server";
import { researchDesignIdeas } from "@/lib/design";

/** Mac weekly job: POST with the sync token -> { added: [titles] }. */
export async function POST(req: NextRequest) {
  const token = process.env.SYNC_TOKEN;
  if (!token || req.headers.get("authorization") !== `Bearer ${token}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const added = await researchDesignIdeas();
    return NextResponse.json({ added });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "failed" },
      { status: 500 },
    );
  }
}
