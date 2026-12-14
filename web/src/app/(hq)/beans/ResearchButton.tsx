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
            else
              setNote(
                "Scouting in the background — new candidates appear here " +
                "in a few minutes. Feel free to leave this page.",
              );
          })
        }
        disabled={pending || note.startsWith("Scouting")}
        className="rounded-full bg-brand px-4 py-2 text-sm font-bold text-cream disabled:opacity-60"
      >
        {note.startsWith("Scouting") ? "🔎 Researching…" : "🔎 Research now"}
      </button>
      {note && <span className="text-xs font-bold text-ink-soft">{note}</span>}
    </div>
  );
}
