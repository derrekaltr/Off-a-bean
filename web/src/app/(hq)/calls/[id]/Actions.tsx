"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteRecording,
  promoteActionItem,
  retryDigest,
} from "@/lib/call-actions";

export function ActionItem({ text }: { text: string }) {
  const [pending, startTransition] = useTransition();
  const [added, setAdded] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3 rounded-card border border-ink/10 bg-paper px-4 py-3">
      <span className="text-sm font-medium">{text}</span>
      <button
        disabled={pending || added}
        onClick={() =>
          startTransition(async () => {
            await promoteActionItem(text, "");
            setAdded(true);
          })
        }
        className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold ${
          added
            ? "bg-mint-soft text-mint"
            : "bg-ink text-cream disabled:opacity-60"
        }`}
      >
        {added ? "✓ Added" : pending ? "Adding…" : "→ Roadmap"}
      </button>
    </div>
  );
}

export function RetryDigestButton({ id }: { id: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  return (
    <div className="flex flex-col gap-1">
      <button
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const res = await retryDigest(id);
            if (res.error) setError(res.error);
            else router.refresh();
          })
        }
        className="self-start rounded-full bg-brand px-4 py-2 text-sm font-bold text-cream disabled:opacity-60"
      >
        {pending ? "Digesting…" : "🧠 Generate digest"}
      </button>
      {error && <p className="text-xs font-bold text-rust">{error}</p>}
    </div>
  );
}

export function DeleteRecording({ id, title }: { id: string; title: string }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  return (
    <button
      onClick={() => {
        if (confirm(`Delete "${title}"?`))
          startTransition(async () => {
            await deleteRecording(id);
            router.push("/calls");
          });
      }}
      disabled={pending}
      className="text-xs font-bold text-ink-soft/60 hover:text-rust"
    >
      ✕ Delete
    </button>
  );
}
