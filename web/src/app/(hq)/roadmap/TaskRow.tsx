"use client";

import { useTransition } from "react";
import type { Task } from "@/db/schema";
import { deleteTask, setTaskStatus } from "@/lib/hq-actions";

const STATUSES = ["todo", "doing", "done", "blocked"] as const;

export function TaskRow({ task }: { task: Task }) {
  const [pending, startTransition] = useTransition();
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-card border border-ink/10 bg-paper px-4 py-3 ${
        task.status === "done" ? "opacity-60" : ""
      }`}
    >
      <div className="min-w-0">
        <div
          className={`text-sm font-bold ${task.status === "done" ? "line-through" : ""}`}
        >
          {task.title}
        </div>
        {(task.owner || task.due || task.notes) && (
          <div className="truncate text-xs font-medium text-ink-soft">
            {[task.owner, task.due && `due ${task.due}`, task.notes]
              .filter(Boolean)
              .join(" · ")}
          </div>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <select
          defaultValue={task.status}
          disabled={pending}
          onChange={(e) =>
            startTransition(() => setTaskStatus(task.id, e.target.value))
          }
          className="rounded-full border border-ink/15 bg-cream px-2 py-1.5 text-xs font-bold"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button
          onClick={() => {
            if (confirm(`Delete "${task.title}"?`))
              startTransition(() => deleteTask(task.id));
          }}
          disabled={pending}
          className="text-xs font-bold text-ink-soft/60 hover:text-rust"
          aria-label="Delete task"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
