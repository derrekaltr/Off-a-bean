export const maxDuration = 300; // Claude calls can run past the default timeout

import { asc } from "drizzle-orm";
import { db } from "@/db";
import { tasks } from "@/db/schema";
import { AdvisorNote } from "../AdvisorNote";
import { NewTaskForm } from "./NewTaskForm";
import { TaskRow } from "./TaskRow";

export const PHASES: { key: string; label: string }[] = [
  { key: "inbox", label: "📞 From calls (sort these)" },
  { key: "formation", label: "1 · Formation & money" },
  { key: "location", label: "2 · Location & lease" },
  { key: "permits", label: "3 · Permits & licenses" },
  { key: "buildout", label: "4 · Buildout" },
  { key: "equipment", label: "5 · Equipment & menu" },
  { key: "people", label: "6 · People & systems" },
  { key: "launch", label: "7 · Launch" },
];

export default async function RoadmapPage() {
  const all = await db.select().from(tasks).orderBy(asc(tasks.sort));
  return (
    <main>
      <AdvisorNote scope="roadmap" />
      <NewTaskForm phases={PHASES} />
      {PHASES.map((phase) => {
        const items = all.filter((t) => t.phase === phase.key);
        if (items.length === 0) return null;
        const done = items.filter((t) => t.status === "done").length;
        return (
          <section key={phase.key} className="mt-6">
            <h2 className="font-display text-lg">
              {phase.label}{" "}
              <span className="text-sm font-bold text-ink-soft">
                {done}/{items.length}
              </span>
            </h2>
            <div className="mt-2 flex flex-col gap-2">
              {items.map((t) => (
                <TaskRow key={t.id} task={t} />
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}
