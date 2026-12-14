"use client";

import { useState, useTransition } from "react";
import {
  findMoreIdeas,
  rebuildTasteNow,
  regenerateBoard,
} from "@/lib/design-actions";

export function FindMoreButton() {
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={() =>
          startTransition(async () => {
            setError(null);
            setMsg(null);
            const res = await findMoreIdeas();
            if (res.error) setError(res.error);
            else
              setMsg(
                "Scouting in the background — new ideas appear here in a few minutes.",
              );
          })
        }
        disabled={pending}
        className="rounded-full bg-brand px-4 py-2 text-sm font-bold text-cream disabled:opacity-60"
      >
        {pending ? "Starting…" : "🔭 Find more ideas"}
      </button>
      {error && <p className="max-w-xs text-right text-xs font-bold text-rust">{error}</p>}
      {msg && <p className="max-w-xs text-right text-xs font-bold text-mint">{msg}</p>}
    </div>
  );
}

export function RegenerateBoardButton({ empty }: { empty: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const res = await regenerateBoard();
            if (res.error) setError(res.error);
          })
        }
        disabled={pending}
        className="rounded-full bg-brand px-4 py-2 text-sm font-bold text-cream disabled:opacity-60"
      >
        {pending
          ? "Drafting… (takes a minute)"
          : empty
            ? "📐 Draft the concept board"
            : "📐 Regenerate board"}
      </button>
      {error && <p className="max-w-xs text-right text-xs font-bold text-rust">{error}</p>}
    </div>
  );
}

export function RebuildTasteButton() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const res = await rebuildTasteNow();
            if (res.error) setError(res.error);
          })
        }
        disabled={pending}
        className="rounded-full border border-ink/15 bg-paper px-4 py-2 text-sm font-bold disabled:opacity-60"
      >
        {pending ? "Rewriting…" : "↻ Rebuild"}
      </button>
      {error && <p className="max-w-xs text-right text-xs font-bold text-rust">{error}</p>}
    </div>
  );
}
