"use client";

import { useState, useTransition } from "react";
import { askAdvisor } from "@/lib/hq-actions";

export function AdvisorButton({ scope }: { scope: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const res = await askAdvisor(scope);
            if (res.error) setError(res.error);
          })
        }
        disabled={pending}
        className="rounded-full bg-brand px-4 py-2 text-sm font-bold text-cream disabled:opacity-60"
      >
        {pending ? "Thinking…" : "🧠 Ask the advisor"}
      </button>
      {error && (
        <p className="max-w-xs text-right text-xs font-bold text-rust">{error}</p>
      )}
    </div>
  );
}
