"use client";

import { useActionState } from "react";
import { createBudgetItem, type FormState } from "@/lib/hq-actions";

export function NewBudgetForm({
  categories,
}: {
  categories: { key: string; label: string }[];
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    createBudgetItem,
    {},
  );
  return (
    <form
      action={formAction}
      className="mt-6 flex flex-wrap items-center gap-2 rounded-card border border-ink/10 bg-paper p-4"
    >
      <input
        name="label"
        required
        placeholder="Add a line item…"
        className="min-w-40 flex-1 rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <select
        name="category"
        className="rounded-2xl border border-ink/15 bg-cream px-2 py-2.5 text-sm font-bold"
      >
        {categories.map((c) => (
          <option key={c.key} value={c.key}>
            {c.label}
          </option>
        ))}
      </select>
      <input
        name="planned"
        type="number"
        required
        placeholder="Planned $"
        className="w-28 rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-cream disabled:opacity-60"
      >
        {pending ? "Adding…" : "Add"}
      </button>
      {state.error && (
        <p className="w-full text-sm font-bold text-rust">{state.error}</p>
      )}
    </form>
  );
}
