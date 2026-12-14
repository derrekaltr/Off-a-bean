import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { beans } from "@/db/schema";
import { Badge } from "@/components/ui";
import { EditBeanForm } from "./EditBeanForm";
import { BeanActions } from "./BeanActions";

export default async function BeanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [bean] = await db.select().from(beans).where(eq(beans.id, id)).limit(1);
  if (!bean) notFound();

  const research = bean.research as {
    sources?: { url: string; title: string }[];
    foundAt?: string;
  } | null;

  return (
    <main>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/beans" className="text-xs font-bold text-brand">
            ← All beans
          </Link>
          <h1 className="font-display mt-1 text-2xl">{bean.name}</h1>
          <div className="mt-1 flex items-center gap-2">
            <Badge value={bean.status} />
            <span className="text-sm font-medium text-ink-soft">
              {bean.addedBy
                ? `added by ${bean.addedBy}`
                : "scouted by the research agent"}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`/flyer/${bean.id}`}
            target="_blank"
            className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-cream"
          >
            🖨 Flyer
          </a>
          <BeanActions bean={bean} />
        </div>
      </div>

      <EditBeanForm bean={bean} />

      {research?.sources?.length ? (
        <section className="mt-6">
          <h2 className="font-display text-lg">Research sources</h2>
          <ul className="mt-2 flex flex-col gap-1">
            {research.sources.slice(0, 10).map((s) => (
              <li key={s.url} className="truncate text-sm">
                <a
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-brand"
                >
                  {s.title || s.url}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
