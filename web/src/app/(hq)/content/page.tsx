export const maxDuration = 300; // Claude calls can run past the default timeout

import { asc } from "drizzle-orm";
import { db } from "@/db";
import { contentItems } from "@/db/schema";
import { AdvisorNote } from "../AdvisorNote";
import { ContentRow } from "./ContentRow";
import { NewContentForm } from "./NewContentForm";

export const MONTH_THEMES: { weeks: number[]; label: string; theme: string }[] = [
  { weeks: [1, 2, 3, 4], label: "Month 1 — The Decision & The Hunt",
    theme: "Launch the storyline, introduce the dream and the team, hunt for the space on camera." },
  { weeks: [5, 6, 7, 8], label: "Month 2 — Money, Paper & Taste",
    theme: "Lease drama, real numbers, permits reality, roaster tastings, brand reveal arc." },
  { weeks: [9, 10, 11, 12], label: "Month 3 — The Build",
    theme: "Demo day to buildout chaos, equipment arrivals, menu R&D, hiring, countdown." },
];

export default async function ContentPage() {
  const all = await db
    .select()
    .from(contentItems)
    .orderBy(asc(contentItems.week), asc(contentItems.sort));
  const posted = all.filter((c) => c.status === "posted").length;
  return (
    <main>
      <p className="mt-6 text-sm font-medium text-ink-soft">
        Mikaela&rsquo;s 12-week storyline: <i>building my first coffee shop in
        Miami</i>. {all.length} pieces planned · {posted} posted. Work the
        statuses left to right: idea → scripted → shot → posted.
        <span className="mt-1 block">
          <b>Standing rule — shoot once, cut twice:</b> every reel/series
          piece also goes out as a TikTok (4.1M &gt; 1.34M): polished cut +
          short caption on IG, rawer cut + lowercase-casual caption on
          TikTok. Items marked “tiktok” are TikTok-first natives.
        </span>
      </p>
      <AdvisorNote scope="content" />
      <NewContentForm />
      {MONTH_THEMES.map((month) => {
        const items = all.filter((c) => month.weeks.includes(c.week));
        if (items.length === 0) return null;
        return (
          <section key={month.label} className="mt-7">
            <h2 className="font-display text-lg">{month.label}</h2>
            <p className="text-xs font-medium text-ink-soft">{month.theme}</p>
            {month.weeks.map((wk) => {
              const wkItems = items.filter((c) => c.week === wk);
              if (wkItems.length === 0) return null;
              return (
                <div key={wk} className="mt-3">
                  <h3 className="text-xs font-extrabold tracking-wide text-brand-dark uppercase">
                    Week {wk}
                  </h3>
                  <div className="mt-1.5 flex flex-col gap-2">
                    {wkItems.map((c) => (
                      <ContentRow key={c.id} item={c} />
                    ))}
                  </div>
                </div>
              );
            })}
          </section>
        );
      })}
    </main>
  );
}
