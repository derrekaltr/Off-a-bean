export const maxDuration = 300; // Claude calls can run past the default timeout

import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { budgetItems, decisions, listings, tasks } from "@/db/schema";
import { Badge, StatTile, moneyCompact } from "@/components/ui";
import { AdvisorNote } from "./AdvisorNote";
import { DeleteDecision, LogDecisionForm } from "./DecisionsSection";

export default async function PulsePage() {
  const [allTasks, budget, activeListings, recentDecisions] = await Promise.all([
    db.select().from(tasks),
    db.select().from(budgetItems),
    db.select().from(listings).where(eq(listings.active, true)),
    db.select().from(decisions).orderBy(desc(decisions.createdAt)).limit(5),
  ]);

  const done = allTasks.filter((t) => t.status === "done").length;
  const blocked = allTasks.filter((t) => t.status === "blocked");
  const doing = allTasks.filter((t) => t.status === "doing");
  const planned = budget.reduce((s, b) => s + b.planned, 0);
  const spent = budget
    .filter((b) => b.status !== "estimate")
    .reduce((s, b) => s + b.actual, 0);
  const newListings = activeListings.filter(
    (l) => Date.now() - l.firstSeen.getTime() < 48 * 3600 * 1000,
  ).length;
  const pct = allTasks.length ? Math.round((done / allTasks.length) * 100) : 0;

  return (
    <main>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile
          label="Buildout"
          value={`${pct}%`}
          sub={`${done}/${allTasks.length} tasks done`}
        />
        <StatTile
          label="Committed"
          value={moneyCompact(spent)}
          sub={`of ${moneyCompact(planned)} planned`}
        />
        <StatTile
          label="Site hunt"
          value={String(activeListings.length)}
          sub={newListings ? `${newListings} new in 48h` : "active listings"}
        />
        <StatTile
          label="Blocked"
          value={String(blocked.length)}
          sub={blocked.length ? "needs a partner" : "nothing stuck 🎉"}
        />
      </div>

      <AdvisorNote scope="pulse" />

      <section className="mt-6">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-lg">In flight</h2>
          <Link href="/roadmap" className="text-sm font-bold text-brand">
            Roadmap →
          </Link>
        </div>
        <div className="mt-2 flex flex-col gap-2">
          {doing.length === 0 && blocked.length === 0 && (
            <p className="rounded-card border border-ink/10 bg-paper p-4 text-sm font-medium text-ink-soft">
              Nothing in progress. Pick the next task off the roadmap.
            </p>
          )}
          {[...blocked, ...doing].slice(0, 6).map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between gap-3 rounded-card border border-ink/10 bg-paper px-4 py-3"
            >
              <div>
                <div className="text-sm font-bold">{t.title}</div>
                <div className="text-xs font-medium text-ink-soft">
                  {t.phase}
                  {t.owner ? ` · ${t.owner}` : ""}
                  {t.due ? ` · due ${t.due}` : ""}
                </div>
              </div>
              <Badge value={t.status} />
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-lg">Decisions</h2>
          <LogDecisionForm />
        </div>
        <div className="mt-2 flex flex-col gap-2">
          {recentDecisions.length === 0 && (
            <p className="rounded-card border border-ink/10 bg-paper p-4 text-sm font-medium text-ink-soft">
              No decisions logged yet — put the calls you make on the record
              so nobody relitigates them later.
            </p>
          )}
          {recentDecisions.map((d) => (
            <div
              key={d.id}
              className="rounded-card border border-ink/10 bg-paper px-4 py-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="text-sm font-bold">{d.title}</div>
                <DeleteDecision id={d.id} title={d.title} />
              </div>
              <div className="text-sm text-ink-soft">{d.decision}</div>
              <div className="mt-1 text-xs font-medium text-ink-soft">
                {d.decidedBy}
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
