import { formatDistanceToNow } from "date-fns";
import { MD } from "@/components/ui";
import { latestAdvice } from "@/lib/advisor";
import { AdvisorButton } from "./AdvisorCard";

export async function AdvisorNote({ scope }: { scope: string }) {
  const note = await latestAdvice(scope);
  return (
    <section className="mt-6 rounded-card border border-brand/25 bg-crema p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-display text-lg">🧠 Advisor&rsquo;s take</h2>
        <AdvisorButton scope={scope} />
      </div>
      {note ? (
        <>
          <div className="mt-2">
            <MD text={note.body} />
          </div>
          <p className="mt-2 text-xs font-medium text-ink-soft">
            {formatDistanceToNow(note.createdAt, { addSuffix: true })}
          </p>
        </>
      ) : (
        <p className="mt-2 text-sm font-medium text-ink-soft">
          No take yet — hit the button and the advisor will review what&rsquo;s
          on this page.
        </p>
      )}
    </section>
  );
}
