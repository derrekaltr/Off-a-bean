"use client";

import { useTransition } from "react";
import type { Vendor } from "@/db/schema";
import { deleteVendor, setVendorStage } from "@/lib/hq-actions";

const STAGES = ["researching", "contacted", "quoted", "selected", "passed"];

export function VendorRow({ vendor }: { vendor: Vendor }) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-ink/10 bg-paper px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-bold">
          {vendor.url ? (
            <a
              href={vendor.url}
              target="_blank"
              className="text-brand underline-offset-2 hover:underline"
            >
              {vendor.name}
            </a>
          ) : (
            vendor.name
          )}{" "}
          <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-brand-dark uppercase">
            {vendor.type}
          </span>
        </div>
        <div className="truncate text-xs font-medium text-ink-soft">
          {[
            vendor.quote ? `quote $${vendor.quote.toLocaleString()}` : "",
            vendor.contact,
            vendor.notes,
          ]
            .filter(Boolean)
            .join(" · ") || "no details yet"}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <select
          defaultValue={vendor.stage}
          disabled={pending}
          onChange={(e) =>
            startTransition(() => setVendorStage(vendor.id, e.target.value))
          }
          className="rounded-full border border-ink/15 bg-cream px-2 py-1.5 text-xs font-bold"
        >
          {STAGES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button
          onClick={() => {
            if (confirm(`Delete "${vendor.name}"?`))
              startTransition(() => deleteVendor(vendor.id));
          }}
          disabled={pending}
          className="text-xs font-bold text-ink-soft/60 hover:text-rust"
          aria-label="Delete vendor"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
