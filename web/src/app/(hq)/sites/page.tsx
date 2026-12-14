/* eslint-disable @next/next/no-img-element */
import { desc, eq } from "drizzle-orm";
import { formatDistanceToNow } from "date-fns";
import { db } from "@/db";
import { listings } from "@/db/schema";
import { Badge, money } from "@/components/ui";

type Advice = {
  verdict?: string;
  offer_range?: string;
  note?: string;
} | null;

export default async function SitesPage() {
  const rows = await db
    .select()
    .from(listings)
    .where(eq(listings.active, true))
    .orderBy(desc(listings.firstSeen));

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
    </main>
  );
}
