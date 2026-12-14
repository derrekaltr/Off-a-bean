"use client";

import { useActionState } from "react";
import { createVendor, type FormState } from "@/lib/hq-actions";

export function NewVendorForm({ types }: { types: string[] }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    createVendor,
    {},
  );
  return (
    <form
      action={formAction}
      className="mt-6 flex flex-wrap items-center gap-2 rounded-card border border-ink/10 bg-paper p-4"
    >
      <input
        name="name"
        required
        placeholder="Vendor name…"
        className="min-w-36 flex-1 rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <select
        name="type"
        className="rounded-2xl border border-ink/15 bg-cream px-2 py-2.5 text-sm font-bold"
      >
        {types.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
      <input
        name="quote"
        type="number"
        placeholder="Quote $"
        className="w-24 rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <input
        name="contact"
        placeholder="Contact"
        className="w-32 rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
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
