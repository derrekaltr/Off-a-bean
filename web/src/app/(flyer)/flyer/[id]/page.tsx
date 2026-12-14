import { notFound } from "next/navigation";
import { format, parseISO } from "date-fns";
import { eq } from "drizzle-orm";
import { renderSVG } from "uqr";
import { db } from "@/db";
import { beans } from "@/db/schema";
import { MD, price } from "@/components/ui";
import { PrintButton } from "./PrintButton";

function Spec({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div>
      <div className="text-[10px] font-extrabold tracking-[0.15em] text-brand uppercase">
        {label}
      </div>
      <div className="mt-0.5 text-sm font-bold">{value}</div>
    </div>
  );
}

export default async function FlyerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [bean] = await db.select().from(beans).where(eq(beans.id, id)).limit(1);
  if (!bean) notFound();

  const origin = [bean.originRegion, bean.originCountry]
    .filter(Boolean)
    .join(", ");
  const notes = (bean.tastingNotes ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const qr = bean.sourceUrl
    ? renderSVG(bean.sourceUrl, { ecc: "M", border: 1 })
    : null;
  const shortUrl = (bean.sourceUrl ?? "")
    .replace(/^https?:\/\/(www\.)?/, "")
    .replace(/\/$/, "");

  return (
    <div className="flyer mx-auto flex min-h-screen max-w-[7.5in] flex-col px-8 py-10 print:min-h-0 print:px-0 print:py-0">
      <PrintButton />

      {/* Masthead */}
      <header className="flex items-baseline justify-between border-b-4 border-brand pb-3">
        <span className="font-display text-lg">☕ Off a Bean</span>
        <span className="text-[11px] font-extrabold tracking-[0.25em] text-brand-dark uppercase">
          Bean of the week
          {bean.featuredWeekStart &&
            ` · ${format(parseISO(bean.featuredWeekStart), "MMM d, yyyy")}`}
        </span>
      </header>

      {/* Name */}
      <section className="mt-8">
        {origin && (
          <div className="text-sm font-extrabold tracking-[0.2em] text-brand uppercase">
            {origin}
          </div>
        )}
        <h1 className="font-display mt-1 text-5xl leading-[1.05]">
          {bean.name}
        </h1>
        {bean.roaster && (
          <p className="mt-2 text-lg font-bold text-ink-soft">
            roasted by {bean.roaster}
          </p>
        )}
      </section>

      {/* Tasting notes */}
      {notes.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {notes.map((t) => (
            <span
              key={t}
              className="rounded-full border-2 border-brand-soft bg-crema px-4 py-1.5 text-sm font-bold text-brand-dark"
            >
              {t}
            </span>
          ))}
        </div>
      )}

      {/* Specs */}
      <section className="mt-7 grid grid-cols-2 gap-x-6 gap-y-4 rounded-card border border-brand-soft bg-crema/60 p-5 sm:grid-cols-3">
        <Spec label="Farm / producer" value={bean.farm ?? ""} />
        <Spec label="Variety" value={bean.variety ?? ""} />
        <Spec label="Process" value={bean.process ?? ""} />
        <Spec label="Altitude" value={bean.altitude ?? ""} />
        <Spec label="Region" value={origin} />
        <Spec
          label="This week"
          value={
            bean.drinkPrice != null ? `cup ${price(bean.drinkPrice)}` : ""
          }
        />
      </section>

      {/* Story */}
      {bean.story && (
        <section className="mt-7">
          <h2 className="text-[11px] font-extrabold tracking-[0.25em] text-brand uppercase">
            The story
          </h2>
          <div className="mt-2 text-[15px]">
            <MD text={bean.story} />
          </div>
        </section>
      )}

      {/* Take it home */}
      <footer className="mt-auto pt-8">
        <div className="flex items-center justify-between gap-6 rounded-card bg-espresso p-5 text-cream">
          <div className="min-w-0">
            <div className="font-display text-xl">Take these beans home</div>
            <p className="mt-1 text-sm font-medium opacity-90">
              {bean.bagPrice != null
                ? `${price(bean.bagPrice)}${bean.bagSize ? ` / ${bean.bagSize} bag` : " a bag"} at the counter — `
                : ""}
              or order straight from the roaster:
            </p>
            {shortUrl && (
              <p className="mt-1 truncate text-sm font-extrabold tracking-wide">
                {shortUrl}
              </p>
            )}
          </div>
          {qr && (
            <div
              className="w-24 shrink-0 rounded-lg bg-cream p-1.5 [&_svg]:h-auto [&_svg]:w-full"
              dangerouslySetInnerHTML={{ __html: qr }}
            />
          )}
        </div>
      </footer>
    </div>
  );
}
