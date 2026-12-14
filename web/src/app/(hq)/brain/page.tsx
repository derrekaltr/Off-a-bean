export const maxDuration = 300; // Claude calls can run past the default timeout

import Link from "next/link";
import { desc } from "drizzle-orm";
import { formatDistanceToNow } from "date-fns";
import { db } from "@/db";
import { brainItems } from "@/db/schema";
import { Badge } from "@/components/ui";
import type { Proposal } from "@/lib/brain";
import { BrainUploadForm, PasteKnowledgeForm } from "./UploadForms";

const KIND_ICON: Record<string, string> = {
  audio: "🎙️", pdf: "📄", doc: "📝", sheet: "📊", text: "🧾", link: "🔗",
};

const STATUS_BADGE: Record<string, string> = {
  uploaded: "todo", extracting: "doing", extracted: "doing",
  processed: "done", failed: "blocked",
};

export default async function BrainPage() {
  const all = await db
    .select()
    .from(brainItems)
    .orderBy(desc(brainItems.createdAt));
  return (
    <main>
      <p className="mt-6 text-sm font-medium text-ink-soft">
        Dump anything the business should know and say what it is:
      </p>
      <ul className="mt-2 flex flex-col gap-1 text-sm font-medium text-ink-soft">
        <li>📞 <b>Recordings of partner calls</b> — voice memos, Zoom audio.
          Transcribed privately on our Mac (~10–20 min), digested into
          decisions + action items you push to the Roadmap.</li>
        <li>📄 PDFs &amp; docs — lease drafts, LOIs, GC bids, permits.</li>
        <li>📊 Spreadsheets — quotes, budgets, projections.</li>
        <li>🧾 Pasted text &amp; research — processed instantly.</li>
      </ul>
      <p className="mt-2 text-sm font-medium text-ink-soft">
        Everything gets a &ldquo;what this means for us&rdquo; summary,
        one-tap proposed updates across the panel, and permanently feeds the
        advisor&rsquo;s context.
      </p>
      <BrainUploadForm />
      <PasteKnowledgeForm />
      <div className="mt-6 flex flex-col gap-2">
        {all.length === 0 && (
          <p className="rounded-card border border-ink/10 bg-paper p-4 text-sm font-medium text-ink-soft">
            Nothing in the Brain yet. Feed it.
          </p>
        )}
        {all.map((item) => {
          const proposals = (item.proposals ?? []) as Proposal[];
          const open = proposals.filter((p) => !p.applied).length;
          return (
            <Link
              key={item.id}
              href={`/brain/${item.id}`}
              className="flex items-center justify-between gap-3 rounded-card border border-ink/10 bg-paper px-4 py-3 transition-shadow hover:shadow-md"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-bold">
                  {KIND_ICON[item.kind] ?? "🧾"} {item.title}
                </div>
                <div className="truncate text-xs font-medium text-ink-soft">
                  {item.uploadedBy} ·{" "}
                  {formatDistanceToNow(item.createdAt, { addSuffix: true })}
                  {item.description ? ` · ${item.description}` : ""}
                  {open > 0 ? ` · ${open} proposal${open === 1 ? "" : "s"} waiting` : ""}
                </div>
              </div>
              <Badge value={STATUS_BADGE[item.status] ?? "todo"} />
            </Link>
          );
        })}
      </div>
    </main>
  );
}
