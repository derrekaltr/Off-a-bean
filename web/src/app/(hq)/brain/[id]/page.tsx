export const maxDuration = 300; // Claude calls can run past the default timeout

import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { format } from "date-fns";
import { db } from "@/db";
import { brainItems } from "@/db/schema";
import { MD } from "@/components/ui";
import type { Proposal } from "@/lib/brain";
import { DeleteBrainItem, ProposalRow, RetryProcessButton } from "./Actions";

const TYPE_LABEL: Record<string, string> = {
  add_task: "➕ Roadmap task",
  add_budget_item: "💵 Budget line",
  add_vendor: "🤝 Vendor",
  log_decision: "📌 Decision",
  note: "🧾 Note",
};

function describePayload(p: Proposal): string {
  const pay = p.payload as Record<string, string | number | undefined>;
  switch (p.type) {
    case "add_task":
      return `${pay.title}${pay.phase ? ` → ${pay.phase}` : ""}${pay.owner ? ` (${pay.owner})` : ""}${pay.due ? `, due ${pay.due}` : ""}`;
    case "add_budget_item":
      return `${pay.label} — $${Number(pay.planned ?? 0).toLocaleString()} planned (${pay.category})`;
    case "add_vendor":
      return `${pay.name} (${pay.type})${pay.quote ? ` — quote $${Number(pay.quote).toLocaleString()}` : ""}`;
    case "log_decision":
      return `${pay.title}: ${pay.decision}`;
    default:
      return String(pay.text ?? "");
  }
}

export default async function BrainItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [item] = await db
    .select().from(brainItems).where(eq(brainItems.id, id)).limit(1);
  if (!item) notFound();
  const proposals = (item.proposals ?? []) as Proposal[];

  return (
    <main className="mt-6">
      <Link href="/brain" className="text-sm font-bold text-brand">
        ← The Brain
      </Link>
      <div className="mt-2 flex items-start justify-between gap-3">
        <h1 className="font-display text-2xl">{item.title}</h1>
        <DeleteBrainItem id={item.id} title={item.title} />
      </div>
      <p className="mt-1 text-xs font-medium text-ink-soft">
        {item.uploadedBy} · {format(item.createdAt, "MMM d, h:mm a")} ·{" "}
        {item.kind} · {item.status}
      </p>
      {item.description && (
        <p className="mt-2 rounded-card border border-ink/10 bg-paper px-4 py-2.5 text-sm font-medium">
          “{item.description}”
        </p>
      )}
      {item.kind === "audio" && item.fileUrl && (
        <audio controls preload="none" src={item.fileUrl} className="mt-3 w-full" />
      )}
      {item.status === "uploaded" && (
        <p className="mt-4 rounded-card border border-ink/10 bg-paper p-4 text-sm font-medium text-ink-soft">
          Waiting for the Mac to extract this — it checks every 10 minutes.
        </p>
      )}
      {item.error && (
        <p className="mt-4 rounded-card bg-rust-soft p-4 text-sm font-bold text-rust">
          {item.error}
        </p>
      )}

      {item.summary && (
        <section className="mt-5 rounded-card border border-brand/25 bg-crema p-5">
          <h2 className="font-display text-lg">What this means for us</h2>
          <div className="mt-2">
            <MD text={item.summary} />
          </div>
        </section>
      )}

      {proposals.length > 0 && (
        <section className="mt-5">
          <h2 className="font-display text-lg">Proposed updates</h2>
          <div className="mt-2 flex flex-col gap-2">
            {proposals.map((p, i) => (
              <ProposalRow
                key={i}
                id={item.id}
                index={i}
                applied={!!p.applied}
                typeLabel={TYPE_LABEL[p.type] ?? p.type}
                description={describePayload(p)}
                rationale={p.rationale}
                isNote={p.type === "note"}
              />
            ))}
          </div>
        </section>
      )}

      {item.extractedText && (
        <details className="mt-5 rounded-card border border-ink/10 bg-paper p-4">
          <summary className="cursor-pointer text-sm font-bold">
            Extracted content
          </summary>
          <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-ink-soft">
            {item.extractedText.slice(0, 20000)}
          </p>
        </details>
      )}
      {item.extractedText && item.status !== "processed" && (
        <div className="mt-4">
          <RetryProcessButton id={item.id} />
        </div>
      )}
      {item.fileUrl && (
        <p className="mt-4 text-xs font-medium">
          <a href={item.fileUrl} target="_blank" className="font-bold text-brand">
            Download original file
          </a>
        </p>
      )}
    </main>
  );
}
