"use client";

import { useActionState, useState } from "react";
import { createBean } from "@/lib/bean-actions";
import type { FormState } from "@/lib/hq-actions";

const input =
  "rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium " +
  "outline-none placeholder:text-ink-soft/60 focus:border-brand";

export function NewBeanForm() {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    createBean,
    {},
  );
  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-5 rounded-full border border-ink/15 bg-paper px-4 py-2 text-sm font-bold"
      >
        + Add a bean by hand
      </button>
    );
  }
  return (
    <form
      action={formAction}
      className="mt-5 flex flex-col gap-2 rounded-card border border-ink/10 bg-paper p-4"
    >
      <div className="flex flex-wrap gap-2">
        <input name="name" required placeholder="Bean / lot name…" className={`${input} min-w-44 flex-1`} />
        <input name="roaster" placeholder="Roaster" className={`${input} min-w-36 flex-1`} />
      </div>
      <div className="flex flex-wrap gap-2">
        <input name="originCountry" placeholder="Country" className={`${input} min-w-28 flex-1`} />
        <input name="originRegion" placeholder="Region" className={`${input} min-w-28 flex-1`} />
        <input name="process" placeholder="Process" className={`${input} min-w-28 flex-1`} />
      </div>
      <input name="tastingNotes" placeholder="Tasting notes (comma-separated)" className={input} />
      <input name="sourceUrl" placeholder="Where to buy (roaster product URL)" className={input} />
      <div className="flex flex-wrap gap-2">
        <input name="bagPrice" type="number" step="0.01" min="0" placeholder="Bag $" className={`${input} w-24`} />
        <input name="bagSize" placeholder="Bag size (12 oz)" className={`${input} w-32`} />
        <input name="drinkPrice" type="number" step="0.01" min="0" placeholder="Cup $" className={`${input} w-24`} />
        <input name="wholesaleCost" type="number" step="0.01" min="0" placeholder="Our cost $" className={`${input} w-28`} />
      </div>
      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-cream disabled:opacity-60"
        >
          {pending ? "Adding…" : "Add bean"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-full border border-ink/15 px-4 py-2.5 text-sm font-bold text-ink-soft"
        >
          Cancel
        </button>
      </div>
      {state.error && (
        <p className="text-sm font-bold text-rust">{state.error}</p>
      )}
    </form>
  );
}
