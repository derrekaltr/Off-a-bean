"use client";

import { useState, useTransition } from "react";
import { researchNow } from "@/lib/bean-actions";

export function ResearchButton() {
  const [pending, startTransition] = useTransition();
  const [note, setNote] = useState("");
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() =>
          startTransition(async () => {
            setNote("");
            const res = await researchNow();
            if (res.error) setNote(res.error);
            else if (!res.added?.length) setNote("Nothing new this time.");
          })
        }
        disabled={pending}
        className="rounded-full bg-brand px-4 py-2 text-sm font-bold text-cream disabled:opacity-60"
      >
        {pending ? "Scouting the world… (takes a minute)" : "🔎 Research now"}
      </button>
      {note && <span className="text-xs font-bold text-ink-soft">{note}</span>}
    </div>
  );
}
