"use client";

import Link from "next/link";
import { useTransition } from "react";
import type { Bean } from "@/db/schema";
import { Badge } from "@/components/ui";
import { deleteBean, featureBean, setBeanStatus } from "@/lib/bean-actions";

export function BeanRow({ bean }: { bean: Bean }) {
  const [pending, startTransition] = useTransition();
  const origin = [bean.originRegion, bean.originCountry]
    .filter(Boolean)
    .join(", ");
  const isCandidate = bean.status === "candidate";
  return (
    <div
      className={`rounded-card border border-ink/10 bg-paper px-4 py-3 ${
        pending ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              href={`/beans/${bean.id}`}
              className="text-sm font-bold hover:text-brand"
            >
              {bean.name}
            </Link>
            {bean.status !== "candidate" && bean.status !== "queued" && (
              <Badge value={bean.status} />
            )}
          </div>
          <p className="mt-0.5 text-[13px] leading-snug font-medium text-ink-soft">
            {[bean.roaster, origin, bean.process].filter(Boolean).join(" · ")}
          </p>
          {bean.tastingNotes && (
            <p className="mt-1 text-[13px] leading-snug text-ink-soft">
              ☕ {bean.tastingNotes}
            </p>
          )}
          {bean.sourceUrl && (
            <a
              href={bean.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-block max-w-full truncate text-xs font-bold text-brand"
            >
              {bean.sourceUrl.replace(/^https?:\/\/(www\.)?/, "").slice(0, 60)}
            </a>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          {bean.bagPrice != null && (
            <span className="text-sm font-bold tabular-nums">
              ${bean.bagPrice}
              {bean.bagSize ? (
                <span className="font-medium text-ink-soft"> / {bean.bagSize}</span>
              ) : null}
            </span>
          )}
          <div className="flex items-center gap-1.5">
            {isCandidate && (
              <button
                onClick={() =>
                  startTransition(() => setBeanStatus(bean.id, "queued"))
                }
                disabled={pending}
                className="rounded-full border border-ink/15 bg-cream px-3 py-1.5 text-xs font-bold"
              >
                Queue
              </button>
            )}
            {bean.status !== "featured" && (
              <button
                onClick={() => startTransition(() => featureBean(bean.id))}
                disabled={pending}
                className="rounded-full bg-ink px-3 py-1.5 text-xs font-bold text-cream"
              >
                Feature
              </button>
            )}
            {(isCandidate || bean.status === "queued") && (
              <button
                onClick={() =>
                  startTransition(() => setBeanStatus(bean.id, "rejected"))
                }
                disabled={pending}
                className="text-xs font-bold text-ink-soft/60 hover:text-rust"
              >
                Pass
              </button>
            )}
            {bean.status === "rejected" && (
              <button
                onClick={() => {
                  if (confirm(`Delete "${bean.name}" for good?`))
                    startTransition(() => deleteBean(bean.id));
                }}
                disabled={pending}
                className="text-xs font-bold text-ink-soft/60 hover:text-rust"
                aria-label="Delete bean"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
