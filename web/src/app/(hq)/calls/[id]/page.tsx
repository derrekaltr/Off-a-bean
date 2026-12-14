export const maxDuration = 300; // Claude calls can run past the default timeout

import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { format } from "date-fns";
import { db } from "@/db";
import { recordings } from "@/db/schema";
import { MD } from "@/components/ui";
import { extractActionItems } from "@/lib/digest";
import { ActionItem, DeleteRecording, RetryDigestButton } from "./Actions";

export default async function CallPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [rec] = await db
    .select()
    .from(recordings)
    .where(eq(recordings.id, id))
    .limit(1);
  if (!rec) notFound();

  const actionItems = rec.digest ? extractActionItems(rec.digest) : [];

  return (
    <main className="mt-6">
      <Link href="/calls" className="text-sm font-bold text-brand">
        ← All calls
      </Link>
      <div className="mt-2 flex items-start justify-between gap-3">
        <h1 className="font-display text-2xl">{rec.title}</h1>
        <DeleteRecording id={rec.id} title={rec.title} />
      </div>
      <p className="mt-1 text-xs font-medium text-ink-soft">
        {rec.uploadedBy} · {format(rec.createdAt, "MMM d, h:mm a")} ·{" "}
        {rec.status}
      </p>

      {rec.audioUrl && (
        <audio controls preload="none" src={rec.audioUrl} className="mt-4 w-full" />
      )}

      {rec.status === "uploaded" && (
        <p className="mt-4 rounded-card border border-ink/10 bg-paper p-4 text-sm font-medium text-ink-soft">
          Waiting for the Mac to pick this up — it checks every 10 minutes.
        </p>
      )}
      {rec.error && (
        <p className="mt-4 rounded-card bg-rust-soft p-4 text-sm font-bold text-rust">
          {rec.error}
        </p>
      )}

      {rec.digest && (
        <section className="mt-5 rounded-card border border-brand/25 bg-crema p-5">
          <MD text={rec.digest} />
        </section>
      )}
      {actionItems.length > 0 && (
        <section className="mt-5">
          <h2 className="font-display text-lg">Push to roadmap</h2>
          <div className="mt-2 flex flex-col gap-2">
            {actionItems.map((item, i) => (
              <ActionItem key={i} text={item} />
            ))}
          </div>
        </section>
      )}
      {rec.transcript && (
        <details className="mt-5 rounded-card border border-ink/10 bg-paper p-4">
          <summary className="cursor-pointer text-sm font-bold">
            Full transcript
          </summary>
          <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-ink-soft">
            {rec.transcript}
          </p>
        </details>
      )}
      {rec.transcript && rec.status !== "digested" && (
        <div className="mt-4">
          <RetryDigestButton id={rec.id} />
        </div>
      )}
    </main>
  );
}
