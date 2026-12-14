export const maxDuration = 300; // "Research now" runs Claude with web search

import Link from "next/link";
import { desc } from "drizzle-orm";
import { format, parseISO } from "date-fns";
import { db } from "@/db";
import { beans, type Bean } from "@/db/schema";
import { price } from "@/components/ui";
import { AdvisorNote } from "../AdvisorNote";
import { BeanRow } from "./BeanRow";
import { NewBeanForm } from "./NewBeanForm";
import { ResearchButton } from "./ResearchButton";

function FeaturedCard({ bean }: { bean: Bean }) {
  const origin = [bean.originRegion, bean.originCountry]
    .filter(Boolean)
    .join(", ");
  const margin =
    bean.bagPrice != null && bean.wholesaleCost != null
      ? bean.bagPrice - bean.wholesaleCost
      : null;
  return (
    <section className="mt-5 rounded-card border border-brand/25 bg-brand-soft/40 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-extrabold tracking-widest text-brand-dark uppercase">
            ☕ This week&rsquo;s bean
            {bean.featuredWeekStart &&
              ` · wk of ${format(parseISO(bean.featuredWeekStart), "MMM d")}`}
          </div>
          <Link
            href={`/beans/${bean.id}`}
            className="font-display mt-1 block text-2xl hover:text-brand-dark"
          >
            {bean.name}
          </Link>
          <p className="mt-0.5 text-sm font-bold text-ink-soft">
            {[bean.roaster, origin].filter(Boolean).join(" · ")}
          </p>
          {bean.tastingNotes && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {bean.tastingNotes.split(",").map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-paper px-2.5 py-0.5 text-xs font-bold text-brand-dark"
                >
                  {t.trim()}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="text-right">
          <div className="text-sm font-bold tabular-nums">
            cup {price(bean.drinkPrice)} · bag {price(bean.bagPrice)}
            {bean.bagSize ? ` / ${bean.bagSize}` : ""}
          </div>
          {margin != null && (
            <div className="mt-0.5 text-xs font-bold text-mint">
              {price(margin)} margin per bag
            </div>
          )}
          <div className="mt-2 flex justify-end gap-2">
            <a
              href={`/flyer/${bean.id}`}
              target="_blank"
              className="rounded-full bg-ink px-4 py-2 text-xs font-bold text-cream"
            >
              🖨 Print flyer
            </a>
            <Link
              href={`/beans/${bean.id}`}
              className="rounded-full border border-ink/15 bg-paper px-4 py-2 text-xs font-bold"
            >
              Edit
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default async function BeansPage() {
  const all = await db.select().from(beans).orderBy(desc(beans.createdAt));
  const featured = all.find((b) => b.status === "featured");
  const candidates = all.filter((b) => b.status === "candidate");
  const queued = all.filter((b) => b.status === "queued");
  const history = all
    .filter((b) => b.status === "archived")
    .sort((a, b) =>
      (b.featuredWeekStart ?? "").localeCompare(a.featuredWeekStart ?? ""),
    );

  return (
    <main>
      <p className="mt-6 text-sm font-medium text-ink-soft">
        The weekly bean: a research agent scouts beans from around the world
        every Monday; you pick what gets served. Each featured bean sells as
        drinks + retail bags and gets a printable in-store flyer.
      </p>

      {featured ? (
        <FeaturedCard bean={featured} />
      ) : (
        <section className="mt-5 rounded-card border border-dashed border-ink/20 bg-paper p-5 text-sm font-medium text-ink-soft">
          No featured bean yet — pick one from the queue below and hit
          <b> Feature</b>.
        </section>
      )}

      <AdvisorNote scope="beans" />

      <section className="mt-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg">
            Scouted candidates{candidates.length ? ` (${candidates.length})` : ""}
          </h2>
          <ResearchButton />
        </div>
        {candidates.length ? (
          <div className="mt-2 flex flex-col gap-2">
            {candidates.map((b) => (
              <BeanRow key={b.id} bean={b} />
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm font-medium text-ink-soft">
            Nothing waiting for review. The agent runs with the Monday text,
            or hit Research now.
          </p>
        )}
      </section>

      <section className="mt-7">
        <h2 className="font-display text-lg">
          Up next{queued.length ? ` (${queued.length})` : ""}
        </h2>
        {queued.length ? (
          <div className="mt-2 flex flex-col gap-2">
            {queued.map((b) => (
              <BeanRow key={b.id} bean={b} />
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm font-medium text-ink-soft">
            The queue is empty — promote a candidate or add one by hand.
          </p>
        )}
        <NewBeanForm />
      </section>

      {history.length > 0 && (
        <section className="mt-7">
          <h2 className="font-display text-lg">Past beans</h2>
          <div className="mt-2 flex flex-col gap-1.5">
            {history.map((b) => (
              <Link
                key={b.id}
                href={`/beans/${b.id}`}
                className="flex items-center justify-between gap-3 rounded-card border border-ink/10 bg-paper px-4 py-2.5"
              >
                <span className="min-w-0 truncate text-sm font-bold">
                  {b.name}
                  <span className="font-medium text-ink-soft">
                    {b.roaster ? ` · ${b.roaster}` : ""}
                  </span>
                </span>
                <span className="shrink-0 text-xs font-bold text-ink-soft">
                  {b.featuredWeekStart
                    ? `wk of ${format(parseISO(b.featuredWeekStart), "MMM d")}`
                    : ""}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {all.some((b) => b.status === "rejected") && (
        <section className="mt-7">
          <h2 className="font-display text-lg">Passed on</h2>
          <div className="mt-2 flex flex-col gap-2 opacity-70">
            {all
              .filter((b) => b.status === "rejected")
              .map((b) => (
                <BeanRow key={b.id} bean={b} />
              ))}
          </div>
        </section>
      )}
    </main>
  );
}
