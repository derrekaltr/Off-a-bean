"use client";

import { useMemo, useState, useTransition } from "react";
import type { DesignIdea } from "@/db/schema";
import { visualizeAllMissing } from "@/lib/design-actions";
import { CATEGORY_META, IdeaCard } from "./IdeaCard";

/** Candidate review area: category filter chips + the card grid, with a
 *  bulk "visualize" button when several ideas are missing images. */
export function CandidateBrowser({ candidates }: { candidates: DesignIdea[] }) {
  const [filter, setFilter] = useState<string>("all");
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<string | null>(null);

  const counts = useMemo(() => {
    const c = new Map<string, number>();
    for (const idea of candidates) {
      c.set(idea.category, (c.get(idea.category) ?? 0) + 1);
    }
    return c;
  }, [candidates]);
  const missing = candidates.filter((x) => !x.imageUrl).length;
  const shown =
    filter === "all" ? candidates : candidates.filter((x) => x.category === filter);

  if (candidates.length === 0) {
    return (
      <p className="mt-3 rounded-card border border-ink/10 bg-paper p-4 text-sm font-medium text-ink-soft">
        Nothing waiting. Hit “Find more ideas” — or new candidates arrive with
        the Monday text.
      </p>
    );
  }

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setFilter("all")}
          className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
            filter === "all"
              ? "bg-ink text-cream"
              : "border border-ink/15 bg-paper text-ink"
          }`}
        >
          All · {candidates.length}
        </button>
        {Object.entries(CATEGORY_META).map(([key, meta]) => {
          const n = counts.get(key) ?? 0;
          if (n === 0) return null;
          return (
            <button
              key={key}
              onClick={() => setFilter(filter === key ? "all" : key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                filter === key
                  ? "bg-ink text-cream"
                  : "border border-ink/15 bg-paper text-ink"
              }`}
            >
              {meta.icon} {meta.label} · {n}
            </button>
          );
        })}
        {missing > 1 && (
          <button
            onClick={() =>
              startTransition(async () => {
                setNotice(null);
                const res = await visualizeAllMissing();
                setNotice(
                  res.error ??
                    "Painting in the background — renders appear as they finish (refresh in a few minutes).",
                );
              })
            }
            disabled={pending}
            className="ml-auto rounded-full border border-brand/40 bg-crema px-3.5 py-1.5 text-xs font-bold text-brand-dark disabled:opacity-60"
          >
            {pending
              ? "Starting…"
              : `✨ Visualize ${missing} missing image${missing === 1 ? "" : "s"}`}
          </button>
        )}
      </div>
      {notice && <p className="mt-2 text-xs font-bold text-ink-soft">{notice}</p>}
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {shown.map((idea) => (
          <IdeaCard key={idea.id} idea={idea} />
        ))}
      </div>
    </div>
  );
}
