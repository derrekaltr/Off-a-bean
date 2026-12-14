"use client";

import { useActionState } from "react";
import { createContentItem, type FormState } from "@/lib/hq-actions";

export function NewContentForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    createContentItem,
    {},
  );
  return (
    <form
      action={formAction}
      className="mt-5 flex flex-wrap items-center gap-2 rounded-card border border-ink/10 bg-paper p-4"
    >
      <input
        name="hook"
        required
        placeholder="New idea / hook…"
        className="min-w-44 flex-1 rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <select
        name="platform"
        className="rounded-2xl border border-ink/15 bg-cream px-2 py-2.5 text-sm font-bold"
      >
        {["reel", "tiktok", "story", "post", "series"].map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
      </select>
      <select
        name="week"
        className="rounded-2xl border border-ink/15 bg-cream px-2 py-2.5 text-sm font-bold"
      >
        {Array.from({ length: 12 }, (_, i) => i + 1).map((w) => (
          <option key={w} value={w}>
            wk {w}
          </option>
        ))}
      </select>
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
