"use client";

import { useActionState, useTransition } from "react";
import {
  createDecision,
  deleteDecision,
  type FormState,
} from "@/lib/hq-actions";

export function NewDecisionForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    createDecision,
    {},
  );
  return (
    <form
      action={formAction}
      className="mt-6 flex flex-col gap-2 rounded-card border border-ink/10 bg-paper p-4"
    >
      <input
        name="title"
        required
        placeholder="Decision title — e.g. “Concept: specialty counter + light food”"
        className="w-full rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <textarea
        name="decision"
        required
        rows={2}
        placeholder="What did we decide?"
        className="w-full rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <input
        name="links"
        placeholder="Links (space docs, LOI, floor plan) — one per line is fine"
        className="w-full rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      {state.error && (
        <p className="text-sm font-bold text-rust">{state.error}</p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="self-end rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-cream disabled:opacity-60"
      >
        {pending ? "Logging…" : "Log decision"}
      </button>
    </form>
  );
}

export function DeleteDecision({ id, title }: { id: string; title: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      onClick={() => {
        if (confirm(`Delete "${title}"?`))
          startTransition(() => deleteDecision(id));
      }}
      disabled={pending}
      className="text-xs font-bold text-ink-soft/60 hover:text-rust"
      aria-label="Delete decision"
    >
      ✕
    </button>
  );
}
