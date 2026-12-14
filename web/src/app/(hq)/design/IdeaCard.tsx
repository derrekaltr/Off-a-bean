"use client";

import { useState, useTransition } from "react";
import type { DesignIdea } from "@/db/schema";
import { MD } from "@/components/ui";
import {
  deleteDesignIdea,
  visualizeIdea,
  voteDesignIdea,
} from "@/lib/design-actions";

export const CATEGORY_META: Record<string, { icon: string; label: string; style: string }> = {
  lighting: { icon: "💡", label: "Lighting", style: "bg-amber-soft text-amber" },
  decor: { icon: "🏮", label: "Decor", style: "bg-brand-soft text-brand-dark" },
  furniture: { icon: "🪑", label: "Furniture", style: "bg-espresso text-cream" },
  material: { icon: "🪵", label: "Material", style: "bg-mint-soft text-mint" },
  palette: { icon: "🎨", label: "Palette", style: "bg-rust-soft text-rust" },
};

export function CategoryPill({ category }: { category: string }) {
  const meta = CATEGORY_META[category] ?? CATEGORY_META.decor;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold tracking-wide uppercase ${meta.style}`}
    >
      <span className="text-[13px] leading-none">{meta.icon}</span>
      {meta.label}
    </span>
  );
}

function AiChip() {
  return (
    <span className="inline-block rounded-full bg-ink/80 px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-cream uppercase">
      ✨ AI render
    </span>
  );
}

export function IdeaImage({
  src,
  className,
  onFail,
}: {
  src: string;
  className: string;
  onFail?: () => void;
}) {
  // Track which src failed so a new URL (e.g. a fresh AI render replacing
  // a hotlink-blocked photo) gets a clean attempt.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === src;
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
      onError={() => {
        setFailedSrc(src);
        onFail?.();
      }}
      className={`bg-brand-soft object-cover ${className}`}
    />
  );
}

/** Card image header: photo (or placeholder with a Visualize button),
 *  category pill overlaid, AI-render chip when the image is generated. */
function IdeaImageHeader({ idea }: { idea: DesignIdea }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // A stored image can still 403 at render time (hotlink-blocked source);
  // treat that the same as having no image so Visualize is offered. Keyed
  // by URL so a fresh render clears the failure.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const imgFailed = failedUrl === (idea.imageUrl ?? "");
  return (
    <div className="relative">
      <IdeaImage
        src={idea.imageUrl ?? ""}
        className="h-48 w-full"
        onFail={() => setFailedUrl(idea.imageUrl ?? "")}
      />
      <div className="absolute top-2 left-2">
        <CategoryPill category={idea.category} />
      </div>
      {idea.imageIsAi && (
        <div className="absolute top-2 right-2">
          <AiChip />
        </div>
      )}
      {(!idea.imageUrl || imgFailed) && (
        <div className="absolute inset-x-0 bottom-2 flex flex-col items-center gap-1">
          <button
            onClick={() =>
              startTransition(async () => {
                setError(null);
                const res = await visualizeIdea(idea.id);
                if (res.error) setError(res.error);
              })
            }
            disabled={pending}
            className="rounded-full bg-ink/85 px-4 py-1.5 text-xs font-bold text-cream disabled:opacity-60"
          >
            {pending ? "Painting… ~15s" : "✨ Visualize in the shop"}
          </button>
          {error && (
            <p className="max-w-[90%] rounded-full bg-paper/90 px-3 py-1 text-center text-[11px] font-bold text-rust">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/** A candidate awaiting a vote. Approve/Reject + optional feedback — the
 *  feedback line is what teaches the taste profile fastest. */
export function IdeaCard({ idea }: { idea: DesignIdea }) {
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState("");
  const [expanded, setExpanded] = useState(false);

  const vote = (status: "approved" | "rejected") =>
    startTransition(() => voteDesignIdea(idea.id, status, feedback).then(() => {}));

  return (
    <div className="flex flex-col overflow-hidden rounded-card border border-ink/10 bg-paper">
      <IdeaImageHeader idea={idea} />
      <div className="flex grow flex-col gap-1.5 p-4">
        <div className="text-[15px] leading-tight font-bold">{idea.title}</div>
        {idea.description && (
          <div onClick={() => setExpanded((v) => !v)} className="cursor-pointer">
            <p
              className={`text-[13px] leading-snug text-ink-soft ${expanded ? "" : "line-clamp-2"}`}
            >
              {idea.description}
            </p>
            {!expanded && idea.description.length > 140 && (
              <span className="text-xs font-bold text-brand">more…</span>
            )}
          </div>
        )}
        {idea.whyItFits && (
          <div className="rounded-2xl bg-crema px-3 py-2 text-[13px] leading-snug">
            <span className="font-bold text-brand-dark">Why it fits: </span>
            <span className="[&_p]:inline [&_p]:text-[13px]">
              <MD text={idea.whyItFits} />
            </span>
          </div>
        )}
        {idea.tags && (
          <div className="flex flex-wrap gap-1">
            {idea.tags.split(",").map((t) => t.trim()).filter(Boolean).map((t) => (
              <span
                key={t}
                className="rounded-full border border-ink/10 bg-cream px-2 py-0.5 text-[11px] font-bold text-ink-soft"
              >
                {t}
              </span>
            ))}
          </div>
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
        <div className="mt-auto flex flex-col gap-2 pt-1">
          <input
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Why? (teaches your taste profile)"
            className="w-full rounded-2xl border border-ink/15 bg-cream px-3 py-2 text-[13px] font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
          />
          <div className="flex items-center gap-2">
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
    </div>
  );
}

/** Compact card for the approved gallery, with an un-approve affordance. */
export function ApprovedCard({ idea }: { idea: DesignIdea }) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="overflow-hidden rounded-card border border-ink/10 bg-paper">
      <div className="relative">
        <IdeaImage src={idea.imageUrl ?? ""} className="h-32 w-full" />
        {idea.imageIsAi && (
          <div className="absolute top-1.5 right-1.5 scale-90">
            <AiChip />
          </div>
        )}
      </div>
      <div className="flex flex-col gap-1 p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="text-sm leading-tight font-bold">{idea.title}</div>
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
