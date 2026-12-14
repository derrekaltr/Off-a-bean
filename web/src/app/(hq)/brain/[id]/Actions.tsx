"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  applyProposal,
  deleteBrainItem,
  retryProcess,
} from "@/lib/brain-actions";

export function ProposalRow({
  id, index, applied, typeLabel, description, rationale, isNote,
}: {
  id: string;
  index: number;
  applied: boolean;
  typeLabel: string;
  description: string;
  rationale: string;
  isNote: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState(applied);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  return (
    <div className="rounded-card border border-ink/10 bg-paper px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-extrabold tracking-wide text-brand-dark uppercase">
            {typeLabel}
          </div>
          <div className="mt-0.5 text-sm font-bold">{description}</div>
          <div className="mt-0.5 text-xs font-medium text-ink-soft">
            {rationale}
          </div>
        </div>
        {!isNote && (
          <button
            disabled={pending || done}
            onClick={() =>
              startTransition(async () => {
                setError(null);
                const res = await applyProposal(id, index);
                if (res.error) setError(res.error);
                else {
                  setDone(true);
                  router.refresh();
                }
              })
            }
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold ${
              done
                ? "bg-mint-soft text-mint"
                : "bg-ink text-cream disabled:opacity-60"
            }`}
          >
            {done ? "✓ Applied" : pending ? "Applying…" : "Apply"}
          </button>
        )}
      </div>
      {error && <p className="mt-1 text-xs font-bold text-rust">{error}</p>}
    </div>
  );
}

export function RetryProcessButton({ id }: { id: string }) {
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
            const res = await retryProcess(id);
            if (res.error) setError(res.error);
            else router.refresh();
          })
        }
        className="self-start rounded-full bg-brand px-4 py-2 text-sm font-bold text-cream disabled:opacity-60"
      >
        {pending ? "Processing…" : "🧠 Process into proposals"}
      </button>
      {error && <p className="text-xs font-bold text-rust">{error}</p>}
    </div>
  );
}

export function DeleteBrainItem({ id, title }: { id: string; title: string }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  return (
    <button
      onClick={() => {
        if (confirm(`Delete "${title}"?`))
          startTransition(async () => {
            await deleteBrainItem(id);
            router.push("/brain");
          });
      }}
      disabled={pending}
      className="text-xs font-bold text-ink-soft/60 hover:text-rust"
    >
      ✕ Delete
    </button>
  );
}
