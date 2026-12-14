export const maxDuration = 300; // Claude calls can run past the default timeout

import { desc } from "drizzle-orm";
import { format } from "date-fns";
import { db } from "@/db";
import { decisions } from "@/db/schema";
import { AdvisorNote } from "../AdvisorNote";
import { DeleteDecision, NewDecisionForm } from "./NewDecisionForm";

export default async function DecisionsPage() {
  const all = await db
    .select()
    .from(decisions)
    .orderBy(desc(decisions.createdAt));
  return (
    <main>
      <AdvisorNote scope="decisions" />
      <NewDecisionForm />
      <div className="mt-6 flex flex-col gap-3">
        {all.length === 0 && (
          <p className="rounded-card border border-ink/10 bg-paper p-4 text-sm font-medium text-ink-soft">
            Log the calls you make — name, concept, location, budget caps —
            so nobody relitigates them in three months.
          </p>
        )}
        {all.map((d) => (
          <div
            key={d.id}
            className="rounded-card border border-ink/10 bg-paper p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-base">{d.title}</h2>
              <DeleteDecision id={d.id} title={d.title} />
            </div>
            <p className="mt-1 text-sm font-medium">{d.decision}</p>
            {d.context && (
              <p className="mt-1 text-sm text-ink-soft">{d.context}</p>
            )}
            {d.links &&
              d.links.split("\n").filter(Boolean).map((url) => (
                <a
                  key={url}
                  href={url}
                  target="_blank"
                  className="mt-1 block truncate text-sm font-bold text-brand"
                >
                  {url}
                </a>
              ))}
            <p className="mt-2 text-xs font-medium text-ink-soft">
              {d.decidedBy} · {format(d.createdAt, "MMM d, yyyy")}
            </p>
          </div>
        ))}
      </div>
    </main>
  );
}
