"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { Bean } from "@/db/schema";
import { deleteBean, featureBean, setBeanStatus } from "@/lib/bean-actions";

export function BeanActions({ bean }: { bean: Bean }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  return (
    <div className="flex items-center gap-2">
      {bean.status !== "featured" && (
        <button
          onClick={() => startTransition(() => featureBean(bean.id))}
          disabled={pending}
          className="rounded-full bg-brand px-4 py-2 text-sm font-bold text-cream disabled:opacity-60"
        >
          Feature this week
        </button>
      )}
      {["candidate", "queued"].includes(bean.status) && (
        <button
          onClick={() => startTransition(() => setBeanStatus(bean.id, "rejected"))}
          disabled={pending}
          className="rounded-full border border-ink/15 px-4 py-2 text-sm font-bold text-ink-soft"
        >
          Pass
        </button>
      )}
      <button
        onClick={() => {
          if (confirm(`Delete "${bean.name}" for good?`))
            startTransition(async () => {
              await deleteBean(bean.id);
              router.push("/beans");
            });
        }}
        disabled={pending}
        className="text-sm font-bold text-ink-soft/60 hover:text-rust"
        aria-label="Delete bean"
      >
        ✕
      </button>
    </div>
  );
}
