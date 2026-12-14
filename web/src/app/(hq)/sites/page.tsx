/* eslint-disable @next/next/no-img-element */
import { desc, eq } from "drizzle-orm";
import { formatDistanceToNow } from "date-fns";
import { db } from "@/db";
import { listings, streets } from "@/db/schema";
import { Badge, MD, money } from "@/components/ui";
import { StreetChart } from "./StreetChart";

type Advice = {
  verdict?: string;
  offer_range?: string;
  note?: string;
} | null;

type StreetProfile = {
  week: number[][];
  venues: number;
  morning_score: number;
  evening_score: number;
  weekend_ratio: number | null;
} | null;

function morningBadge(score: number) {
  const tone =
    score >= 55 ? "good deal" : score >= 35 ? "fair" : "overpriced";
  return <Badge value={tone} />;
}

export default async function SitesPage() {
  const [rows, streetRows] = await Promise.all([
    db
      .select()
      .from(listings)
      .where(eq(listings.active, true))
      .orderBy(desc(listings.firstSeen)),
    db.select().from(streets),
  ]);
  const streetMap = new Map(streetRows.map((s) => [s.key, s]));

  return (
    <main>
      <p className="mt-6 text-sm font-medium text-ink-soft">
        Retail for lease in Wynwood &amp; Edgewater, 1,500–3,000 sqft, scanned
        twice daily. Tap a card to open the listing.
      </p>
      {rows.length === 0 && (
        <p className="mt-4 rounded-card border border-ink/10 bg-paper p-4 text-sm font-medium text-ink-soft">
          No listings synced yet — the scanner pushes here after each run.
        </p>
      )}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {rows.map((l) => {
          const advice = l.advice as Advice;
          const isNew =
            Date.now() - l.firstSeen.getTime() < 48 * 3600 * 1000;
          return (
            <a
              key={l.dedupeKey}
              href={l.url ?? "#"}
              target="_blank"
              className="group overflow-hidden rounded-card border border-ink/10 bg-paper transition-shadow hover:shadow-lg"
            >
              {l.photoUrl ? (
                <img
                  src={l.photoUrl}
                  alt=""
                  loading="lazy"
                  className="h-44 w-full bg-brand-soft object-cover"
                />
              ) : (
                <div className="flex h-44 w-full items-center justify-center bg-brand-soft text-4xl">
                  ☕
                </div>
              )}
              <div className="flex flex-col gap-1.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-[15px] font-bold leading-tight group-hover:text-brand">
                    {l.title || l.address}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {isNew && <Badge value="new" />}
                    <span className="inline-block rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide text-brand-dark uppercase">
                      {l.neighborhood}
                    </span>
                  </div>
                </div>
                <div className="text-sm text-ink-soft">{l.address}</div>
                <div className="text-sm font-medium">
                  {l.sqftDisplay} ·{" "}
                  <span className="font-bold text-brand">{l.priceDisplay}</span>
                  {l.monthly ? ` · ≈${money(l.monthly)}/mo` : ""}
                </div>
                {l.street && streetMap.has(l.street) && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[12.5px] font-medium text-ink-soft">
                    <span className="font-bold text-brand-dark">
                      {streetMap.get(l.street)!.label}
                    </span>
                    {(() => {
                      const prof = streetMap.get(l.street)!
                        .profile as StreetProfile;
                      return prof ? (
                        <>
                          · morning {prof.morning_score}/100{" "}
                          {morningBadge(prof.morning_score)}
                        </>
                      ) : (
                        <span>· street report below ↓</span>
                      );
                    })()}
                  </div>
                )}
                {advice?.note && (
                  <div className="mt-1 rounded-r-lg border-l-3 border-brand bg-crema px-3 py-2 text-[13px] leading-snug">
                    {advice.verdict && <Badge value={advice.verdict} />}
                    {advice.offer_range && (
                      <span className="ml-1.5 text-xs font-bold">
                        offer: {advice.offer_range}
                      </span>
                    )}
                    <div className="mt-1">{advice.note}</div>
                  </div>
                )}
                <div className="mt-1 text-xs font-medium text-ink-soft">
                  via {l.source} · first seen{" "}
                  {formatDistanceToNow(l.firstSeen, { addSuffix: true })}
                </div>
              </div>
            </a>
          );
        })}
      </div>

      {streetRows.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-xl">Street reports</h2>
          <p className="mt-1 text-sm font-medium text-ink-soft">
            Foot-traffic intelligence per corridor. The shaded band is the
            7–11 AM coffee window — the hours that decide this business.
          </p>
          <div className="mt-3 flex flex-col gap-4">
            {streetRows.map((st) => {
              const prof = st.profile as StreetProfile;
              const count = rows.filter((l) => l.street === st.key).length;
              return (
                <div
                  key={st.key}
                  id={`street-${st.key}`}
                  className="rounded-card border border-ink/10 bg-paper p-5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-base">{st.label}</h3>
                    <span className="text-xs font-bold text-ink-soft">
                      {count} active listing{count === 1 ? "" : "s"} here
                    </span>
                  </div>
                  {prof ? (
                    <>
                      <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-xl bg-crema p-2">
                          <div className="font-display text-lg">
                            {prof.morning_score}
                          </div>
                          <div className="text-[10px] font-bold text-ink-soft uppercase">
                            morning score
                          </div>
                        </div>
                        <div className="rounded-xl bg-crema p-2">
                          <div className="font-display text-lg">
                            {prof.evening_score}
                          </div>
                          <div className="text-[10px] font-bold text-ink-soft uppercase">
                            evening score
                          </div>
                        </div>
                        <div className="rounded-xl bg-crema p-2">
                          <div className="font-display text-lg">
                            {prof.weekend_ratio ?? "—"}×
                          </div>
                          <div className="text-[10px] font-bold text-ink-soft uppercase">
                            weekend vs weekday
                          </div>
                        </div>
                      </div>
                      <StreetChart profile={prof} />
                    </>
                  ) : (
                    <p className="mt-2 rounded-xl bg-crema px-3 py-2 text-xs font-medium text-ink-soft">
                      Hourly busyness curves activate once a BestTime API key
                      is added on the scanner Mac (BESTTIME_API_KEY in .env,
                      then run the streetpulse worker).
                    </p>
                  )}
                  {st.brief && (
                    <div className="mt-3 border-t border-ink/10 pt-3">
                      <MD text={st.brief} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}
