export const maxDuration = 300; // Claude calls can run past the default timeout

import { asc } from "drizzle-orm";
import { db } from "@/db";
import { budgetItems, vendors } from "@/db/schema";
import { StatTile, money, moneyCompact } from "@/components/ui";
import { AdvisorNote } from "../AdvisorNote";
import { BudgetRow } from "./BudgetRow";
import { NewVendorForm } from "./NewVendorForm";
import { VendorRow } from "./VendorRow";
import { NewBudgetForm } from "./NewBudgetForm";

export const CATEGORIES: { key: string; label: string }[] = [
  { key: "deposits", label: "Lease & deposits" },
  { key: "buildout", label: "Buildout & construction" },
  { key: "equipment", label: "Equipment" },
  { key: "fees", label: "Licenses, permits & professional fees" },
  { key: "opening", label: "Branding & opening" },
  { key: "working_capital", label: "Working capital" },
];

export default async function BudgetPage() {
  const [items, allVendors] = await Promise.all([
    db.select().from(budgetItems).orderBy(asc(budgetItems.createdAt)),
    db.select().from(vendors).orderBy(asc(vendors.createdAt)),
  ]);
  const planned = items.reduce((s, i) => s + i.planned, 0);
  const committed = items
    .filter((i) => i.status !== "estimate")
    .reduce((s, i) => s + i.actual, 0);
  const paid = items
    .filter((i) => i.status === "paid")
    .reduce((s, i) => s + i.actual, 0);

  return (
    <main>
      <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
        <StatTile label="Planned" value={moneyCompact(planned)} />
        <StatTile label="Committed" value={moneyCompact(committed)} />
        <StatTile label="Paid out" value={moneyCompact(paid)} />
      </div>
      <AdvisorNote scope="budget" />
      <NewBudgetForm categories={CATEGORIES} />
      {CATEGORIES.map((cat) => {
        const rows = items.filter((i) => i.category === cat.key);
        if (rows.length === 0) return null;
        const catPlanned = rows.reduce((s, i) => s + i.planned, 0);
        const catActual = rows.reduce((s, i) => s + i.actual, 0);
        return (
          <section key={cat.key} className="mt-6">
            <h2 className="font-display flex items-baseline justify-between text-lg">
              {cat.label}
              <span className="text-sm font-bold text-ink-soft">
                {money(catActual)} / {money(catPlanned)}
              </span>
            </h2>
            <div className="mt-2 flex flex-col gap-2">
              {rows.map((i) => (
                <BudgetRow key={i.id} item={i} />
              ))}
            </div>
          </section>
        );
      })}

      <section className="mt-10">
        <h2 className="font-display text-xl">Vendors &amp; quotes</h2>
        <p className="mt-1 text-xs font-medium text-ink-soft">
          Roasters, GCs, equipment, POS — who we&rsquo;re paying and where
          each conversation stands.
        </p>
        <NewVendorForm types={VENDOR_TYPES} />
        <div className="mt-3 flex flex-col gap-2">
          {allVendors.length === 0 && (
            <p className="rounded-card border border-ink/10 bg-paper p-4 text-sm font-medium text-ink-soft">
              No vendors yet — start with a coffee roaster and a GC.
            </p>
          )}
          {allVendors.map((v) => (
            <VendorRow key={v.id} vendor={v} />
          ))}
        </div>
      </section>
    </main>
  );
}

const VENDOR_TYPES = [
  "roaster", "espresso", "contractor", "architect", "pos",
  "furniture", "signage", "other",
];
