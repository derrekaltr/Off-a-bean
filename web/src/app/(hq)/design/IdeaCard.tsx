"use client";

import { useState, useTransition } from "react";
import type { DesignIdea } from "@/db/schema";
import { deleteDesignIdea, voteDesignIdea } from "@/lib/design-actions";

const CATEGORY_STYLE: Record<string, string> = {
  lighting: "bg-amber-soft text-amber",
  decor: "bg-brand-soft text-brand-dark",
  furniture: "bg-espresso text-cream",
  material: "bg-mint-soft text-mint",
  palette: "bg-rust-soft text-rust",
};

export function IdeaImage({
  src,
  className,
}: {
  src: string;
  className: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={`flex items-center justify-center bg-brand-soft text-4xl ${className}`}>
        ☕
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`bg-brand-soft object-cover ${className}`}
    />
  );
}

export function CategoryPill({ category }: { category: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold tracking-wide uppercase ${
        CATEGORY_STYLE[category] ?? CATEGORY_STYLE.decor
      }`}
    >
      {category}
    </span>
  );
}

/** A candidate awaiting a vote. Approve/Reject + optional feedback — the
 *  feedback line is what teaches the taste profile fastest. */
export function IdeaCard({ idea }: { idea: DesignIdea }) {
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState("");

  const vote = (status: "approved" | "rejected") =>
    startTransition(() => voteDesignIdea(idea.id, status, feedback).then(() => {}));

  return (
    <div className="overflow-hidden rounded-card border border-ink/10 bg-paper">
      <IdeaImage src={idea.imageUrl ?? ""} className="h-44 w-full" />
      <div className="flex flex-col gap-1.5 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="text-[15px] font-bold leading-tight">{idea.title}</div>
          <CategoryPill category={idea.category} />
        </div>
        {idea.description && (
          <p className="text-[13px] leading-snug text-ink-soft">{idea.description}</p>
        )}
        {idea.whyItFits && (
          <p className="text-[13px] leading-snug font-medium">
            <span className="font-bold text-brand-dark">Why it fits:</span>{" "}
            {idea.whyItFits}
          </p>
        )}
        {idea.tags && (
          <p className="text-xs font-medium text-ink-soft">{idea.tags}</p>
        )}
        {idea.sourceUrl && (
          <a
            href={idea.sourceUrl}
            target="_blank"
            className="text-xs font-bold text-brand hover:underline"
          >
            View source ↗
          </a>
        )}
        <input
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          placeholder="Why? (teaches your taste profile)"
          className="mt-1 w-full rounded-2xl border border-ink/15 bg-cream px-3 py-2 text-[13px] font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
        />
        <div className="mt-1 flex items-center gap-2">
          <button
            onClick={() => vote("approved")}
            disabled={pending}
            className="flex-1 rounded-full bg-ink px-4 py-2 text-sm font-bold text-cream disabled:opacity-60"
          >
            {pending ? "…" : "👍 Approve"}
          </button>
          <button
            onClick={() => vote("rejected")}
            disabled={pending}
            className="flex-1 rounded-full border border-ink/15 bg-paper px-4 py-2 text-sm font-bold text-rust disabled:opacity-60"
          >
            {pending ? "…" : "👎 Pass"}
          </button>
          <button
            onClick={() => {
              if (confirm(`Delete "${idea.title}"?`))
                startTransition(() => deleteDesignIdea(idea.id));
            }}
            disabled={pending}
            className="shrink-0 text-xs font-bold text-ink-soft/60 hover:text-rust"
            aria-label="Delete idea"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}

/** Compact card for the approved gallery, with an un-approve affordance. */
export function ApprovedCard({ idea }: { idea: DesignIdea }) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="overflow-hidden rounded-card border border-ink/10 bg-paper">
      <IdeaImage src={idea.imageUrl ?? ""} className="h-32 w-full" />
      <div className="flex flex-col gap-1 p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="text-sm font-bold leading-tight">{idea.title}</div>
          <button
            onClick={() =>
              startTransition(() =>
                voteDesignIdea(idea.id, "rejected", idea.feedback ?? "").then(() => {}),
              )
            }
            disabled={pending}
            title="Changed your mind? Move to rejected."
            className="shrink-0 text-xs font-bold text-ink-soft/60 hover:text-rust"
          >
            ✕
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <CategoryPill category={idea.category} />
          {idea.source === "upload" && (
            <span className="text-[10px] font-extrabold tracking-wide text-brand-dark uppercase">
              your upload
            </span>
          )}
        </div>
        {idea.feedback && (
          <p className="text-xs font-medium text-ink-soft">“{idea.feedback}”</p>
        )}
        {idea.sourceUrl && (
          <a
            href={idea.sourceUrl}
            target="_blank"
            className="text-xs font-bold text-brand hover:underline"
          >
            Source ↗
          </a>
        )}
      </div>
    </div>
  );
}
