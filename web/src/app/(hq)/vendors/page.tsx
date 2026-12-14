export const maxDuration = 300; // Claude calls can run past the default timeout

import { asc } from "drizzle-orm";
import { db } from "@/db";
import { vendors } from "@/db/schema";
import { AdvisorNote } from "../AdvisorNote";
import { NewVendorForm } from "./NewVendorForm";
import { VendorRow } from "./VendorRow";

export const VENDOR_TYPES = [
  "roaster",
  "espresso",
  "contractor",
  "architect",
  "pos",
  "furniture",
  "signage",
  "other",
];

export default async function VendorsPage() {
  const all = await db.select().from(vendors).orderBy(asc(vendors.createdAt));
  return (
    <main>
      <AdvisorNote scope="vendors" />
      <NewVendorForm types={VENDOR_TYPES} />
      <div className="mt-6 flex flex-col gap-2">
        {all.length === 0 && (
          <p className="rounded-card border border-ink/10 bg-paper p-4 text-sm font-medium text-ink-soft">
            No vendors yet — start with a coffee roaster and a GC.
          </p>
        )}
        {all.map((v) => (
          <VendorRow key={v.id} vendor={v} />
        ))}
      </div>
    </main>
  );
}
