export const maxDuration = 300; // Claude calls can run past the default timeout

import { formatDistanceToNow } from "date-fns";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { designBoards, designIdeas } from "@/db/schema";
import { MD, StatTile } from "@/components/ui";
import { latestAdvice } from "@/lib/advisor";
import { BOARD_ZONES, type BoardZone } from "@/lib/design";
import { AdvisorNote } from "../AdvisorNote";
import { FindMoreButton, RebuildTasteButton, RegenerateBoardButton } from "./Buttons";
import { ApprovedCard, IdeaCard, IdeaImage } from "./IdeaCard";
import { MoodUploadForm, NewIdeaForm } from "./MoodUploadForm";

const ZONE_TITLES = new Map<string, string>(
  BOARD_ZONES.map((z) => [z.key, z.title]),
);

export default async function DesignPage() {
  const [ideas, boards, taste] = await Promise.all([
    db.select().from(designIdeas).orderBy(desc(designIdeas.createdAt)),
    db.select().from(designBoards).orderBy(desc(designBoards.version)),
    latestAdvice("design-taste"),
  ]);
  const candidates = ideas.filter((x) => x.status === "candidate");
  const approved = ideas.filter((x) => x.status === "approved");
  const board = boards[0] ?? null;
  const ideaById = new Map(ideas.map((x) => [x.id, x]));

  // Approved gallery grouped by board zone when assigned, else by category.
  const groups = new Map<string, typeof approved>();
  for (const idea of approved) {
    const key = idea.zone
      ? (ZONE_TITLES.get(idea.zone) ?? idea.zone)
      : idea.category;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(idea);
  }

  return (
    <main>
      <p className="mt-6 text-sm font-medium text-ink-soft">
        The shop&rsquo;s interior: hints of Japan, statement pieces people
        photograph, lighting that carries the vibe. Vote on ideas below —
        every 👍/👎 (and especially every <i>why</i>) teaches the taste
        profile, which steers the next batch and the concept board.
      </p>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <StatTile label="To review" value={String(candidates.length)} />
        <StatTile label="Approved" value={String(approved.length)} />
        <StatTile
          label="Board"
          value={board ? `v${board.version}` : "—"}
          sub={board ? formatDistanceToNow(board.createdAt, { addSuffix: true }) : "not drafted yet"}
        />
      </div>

      <AdvisorNote scope="design" />

      <section className="mt-6 rounded-card border border-brand/25 bg-crema p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-lg">🎨 Your taste profile</h2>
          <RebuildTasteButton />
        </div>
        {taste ? (
          <>
            <div className="mt-2">
              <MD text={taste.body} />
            </div>
            <p className="mt-2 text-xs font-medium text-ink-soft">
              {formatDistanceToNow(taste.createdAt, { addSuffix: true })}
            </p>
          </>
        ) : (
          <p className="mt-2 text-sm font-medium text-ink-soft">
            Vote on a few ideas (with a word or two on <i>why</i>) and the
            taste profile writes itself.
          </p>
        )}
      </section>

      <section className="mt-7">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-lg">To review</h2>
          <FindMoreButton />
        </div>
        {candidates.length === 0 ? (
          <p className="mt-3 rounded-card border border-ink/10 bg-paper p-4 text-sm font-medium text-ink-soft">
            Nothing waiting. Hit “Find more ideas” — or new candidates arrive
            with the Monday text.
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {candidates.map((idea) => (
              <IdeaCard key={idea.id} idea={idea} />
            ))}
          </div>
        )}
        <MoodUploadForm />
        <NewIdeaForm />
      </section>

      {approved.length > 0 && (
        <section className="mt-7">
          <h2 className="font-display text-lg">Approved</h2>
          {[...groups.entries()].map(([label, items]) => (
            <div key={label} className="mt-3">
              <h3 className="text-xs font-extrabold tracking-wide text-brand-dark uppercase">
                {label}
              </h3>
              <div className="mt-1.5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {items.map((idea) => (
                  <ApprovedCard key={idea.id} idea={idea} />
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="mt-7">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-lg">Concept board</h2>
          <RegenerateBoardButton empty={!board} />
        </div>
        {!board ? (
          <p className="mt-3 rounded-card border border-ink/10 bg-paper p-4 text-sm font-medium text-ink-soft">
            Approve a few ideas first, then draft the board — a zone-by-zone
            designer&rsquo;s brief built from your taste profile and approved
            pieces.
          </p>
        ) : (
          <div className="mt-3 rounded-card border border-ink/10 bg-paper p-5">
            {board.summary && (
              <p className="text-sm font-medium italic">{board.summary}</p>
            )}
            {((board.zones as BoardZone[] | null) ?? []).map((zone) => {
              const attached = zone.ideaIds
                .map((id) => ideaById.get(id))
                .filter((x) => x && x.status === "approved");
              return (
                <div key={zone.key} className="mt-5">
                  <h3 className="font-display text-base">{zone.title}</h3>
                  <div className="mt-1">
                    <MD text={zone.md} />
                  </div>
                  {attached.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {attached.map((idea) => (
                        <div
                          key={idea!.id}
                          className="flex items-center gap-2 rounded-full border border-ink/10 bg-cream py-1 pr-3 pl-1"
                        >
                          <IdeaImage
                            src={idea!.imageUrl ?? ""}
                            className="h-7 w-7 rounded-full text-sm"
                          />
                          <span className="text-xs font-bold">{idea!.title}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            <p className="mt-4 text-xs font-medium text-ink-soft">
              v{board.version}
              {board.generatedBy ? ` · ${board.generatedBy}` : ""} ·{" "}
              {formatDistanceToNow(board.createdAt, { addSuffix: true })}
            </p>
          </div>
        )}
        {boards.length > 1 && (
          <details className="mt-3">
            <summary className="cursor-pointer text-sm font-bold text-brand">
              Previous versions ({boards.length - 1})
            </summary>
            <ul className="mt-2 flex flex-col gap-1.5">
              {boards.slice(1).map((b) => (
                <li
                  key={b.id}
                  className="rounded-card border border-ink/10 bg-paper px-4 py-2.5 text-sm font-medium"
                >
                  <span className="font-bold">v{b.version}</span> ·{" "}
                  {formatDistanceToNow(b.createdAt, { addSuffix: true })}
                  {b.summary ? ` — ${b.summary}` : ""}
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>
    </main>
  );
}
