"use client";

import { useActionState } from "react";
import { createTask, type FormState } from "@/lib/hq-actions";

export function NewTaskForm({
  phases,
}: {
  phases: { key: string; label: string }[];
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    createTask,
    {},
  );
  return (
    <form
      action={formAction}
      className="mt-6 flex flex-wrap items-center gap-2 rounded-card border border-ink/10 bg-paper p-4"
    >
      <input
        name="title"
        required
        placeholder="Add a task…"
        className="min-w-40 flex-1 rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <select
        name="phase"
        className="rounded-2xl border border-ink/15 bg-cream px-2 py-2.5 text-sm font-bold"
      >
        {phases.map((p) => (
          <option key={p.key} value={p.key}>
            {p.label.split("·")[1]?.trim() ?? p.key}
          </option>
        ))}
      </select>
      <input
        name="owner"
        placeholder="Owner"
        className="w-24 rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <input
        name="due"
        type="date"
        className="rounded-2xl border border-ink/15 bg-paper px-3 py-2 text-sm font-medium outline-none focus:border-brand"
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
