export const maxDuration = 300; // Claude calls can run past the default timeout

import Link from "next/link";
import { desc } from "drizzle-orm";
import { formatDistanceToNow } from "date-fns";
import { db } from "@/db";
import { recordings } from "@/db/schema";
import { Badge } from "@/components/ui";
import { PasteTranscriptForm, UploadAudioForm } from "./UploadForms";

const STATUS_BADGE: Record<string, string> = {
  uploaded: "todo",
  transcribing: "doing",
  transcribed: "doing",
  digested: "done",
  failed: "blocked",
};

const STATUS_LABEL: Record<string, string> = {
  uploaded: "waiting for transcription",
  transcribing: "transcribing on the Mac",
  transcribed: "transcribed — digest pending",
  digested: "digested",
  failed: "failed",
};

export default async function CallsPage() {
  const all = await db
    .select()
    .from(recordings)
    .orderBy(desc(recordings.createdAt));
  return (
    <main>
      <p className="mt-6 text-sm font-medium text-ink-soft">
        Drop a recording of a partner call (voice memo, Zoom audio — anything).
        The Mac transcribes it, the advisor digests it into decisions and
        action items, and you push the action items straight onto the roadmap.
      </p>
      <UploadAudioForm />
      <PasteTranscriptForm />
      <div className="mt-6 flex flex-col gap-2">
        {all.length === 0 && (
          <p className="rounded-card border border-ink/10 bg-paper p-4 text-sm font-medium text-ink-soft">
            No calls yet.
          </p>
        )}
        {all.map((r) => (
          <Link
            key={r.id}
            href={`/calls/${r.id}`}
            className="flex items-center justify-between gap-3 rounded-card border border-ink/10 bg-paper px-4 py-3 transition-shadow hover:shadow-md"
          >
            <div className="min-w-0">
              <div className="truncate text-sm font-bold">{r.title}</div>
              <div className="text-xs font-medium text-ink-soft">
                {r.uploadedBy} ·{" "}
                {formatDistanceToNow(r.createdAt, { addSuffix: true })} ·{" "}
                {STATUS_LABEL[r.status] ?? r.status}
              </div>
            </div>
            <Badge value={STATUS_BADGE[r.status] ?? "todo"} />
          </Link>
        ))}
      </div>
    </main>
  );
}
