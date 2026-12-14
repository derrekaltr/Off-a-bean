"use client";

import { useTransition } from "react";
import type { contentItems } from "@/db/schema";
import { deleteContentItem, setContentStatus } from "@/lib/hq-actions";

type Item = typeof contentItems.$inferSelect;

const PLATFORM_STYLE: Record<string, string> = {
  reel: "bg-brand-soft text-brand-dark",
  tiktok: "bg-espresso text-cream",
  story: "bg-amber-soft text-amber",
  post: "bg-mint-soft text-mint",
  series: "bg-rust-soft text-rust",
};

export function ContentRow({ item }: { item: Item }) {
  const [pending, startTransition] = useTransition();
  return (
    <div
      className={`rounded-card border border-ink/10 bg-paper px-4 py-3 ${
        item.status === "posted" ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold tracking-wide uppercase ${
                PLATFORM_STYLE[item.platform] ?? PLATFORM_STYLE.post
              }`}
            >
              {item.platform}
            </span>
            <span className="text-sm font-bold">{item.hook}</span>
          </div>
          {item.concept && (
            <p className="mt-1 text-[13px] leading-snug text-ink-soft">
              {item.concept}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <select
            defaultValue={item.status}
            disabled={pending}
            onChange={(e) =>
              startTransition(() => setContentStatus(item.id, e.target.value))
            }
            className="rounded-full border border-ink/15 bg-cream px-2 py-1.5 text-xs font-bold"
          >
            {["idea", "scripted", "shot", "posted"].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            onClick={() => {
              if (confirm(`Delete "${item.hook}"?`))
                startTransition(() => deleteContentItem(item.id));
            }}
            disabled={pending}
            className="text-xs font-bold text-ink-soft/60 hover:text-rust"
            aria-label="Delete content idea"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}
