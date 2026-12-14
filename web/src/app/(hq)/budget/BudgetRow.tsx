"use client";

import { useRef, useTransition } from "react";
import type { BudgetItem } from "@/db/schema";
import { deleteBudgetItem, updateBudgetItem } from "@/lib/hq-actions";

export function BudgetRow({ item }: { item: BudgetItem }) {
  const [pending, startTransition] = useTransition();
  const actualRef = useRef<HTMLInputElement>(null);
  const statusRef = useRef<HTMLSelectElement>(null);

  const save = () =>
    startTransition(() =>
      updateBudgetItem(
        item.id,
        parseFloat(actualRef.current?.value ?? "0"),
        statusRef.current?.value ?? item.status,
      ),
    );

  const over = item.actual > item.planned && item.planned > 0;

  return (
    <div className="flex flex-col gap-2 rounded-card border border-ink/10 bg-paper px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 sm:flex-1">
        <div className="text-sm font-bold">{item.label}</div>
        <div className="text-xs font-medium text-ink-soft">
          planned ${item.planned.toLocaleString()}
          {over && (
            <span className="font-extrabold text-rust"> · over plan</span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs font-bold text-ink-soft">actual $</span>
        <input
          ref={actualRef}
          type="number"
          defaultValue={item.actual || ""}
          onBlur={save}
          placeholder="0"
          className="w-24 rounded-2xl border border-ink/15 bg-cream px-2 py-1.5 text-sm font-bold outline-none focus:border-brand"
        />
        <select
          ref={statusRef}
          defaultValue={item.status}
          disabled={pending}
          onChange={save}
          className="rounded-full border border-ink/15 bg-cream px-2 py-1.5 text-xs font-bold"
        >
          <option value="estimate">estimate</option>
          <option value="committed">committed</option>
          <option value="paid">paid</option>
        </select>
        <button
          onClick={() => {
            if (confirm(`Delete "${item.label}"?`))
              startTransition(() => deleteBudgetItem(item.id));
          }}
          disabled={pending}
          className="text-xs font-bold text-ink-soft/60 hover:text-rust"
          aria-label="Delete line"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
