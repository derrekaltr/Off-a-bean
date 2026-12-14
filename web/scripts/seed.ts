/**
 * Seed the HQ with the opening roadmap, starter budget and vendor list.
 * Idempotent: skips any table that already has rows.
 * Run: npm run db:seed
 */
import { db } from "../src/db";
import { budgetItems, tasks, vendors } from "../src/db/schema";

const ROADMAP: [phase: string, title: string, notes?: string][] = [
  // 1 · Formation & money
  ["formation", "Form the LLC (Sunbiz) + operating agreement between partners"],
  ["formation", "Get EIN, open business bank account"],
  ["formation", "Agree total budget cap & each partner's contribution", "log it in Decisions"],
  ["formation", "Business insurance quotes (GL + property; workers comp when hiring)"],
  // 2 · Location & lease
  ["location", "Tour shortlisted Wynwood/Edgewater spaces", "from the Site Hunt tab"],
  ["location", "Verify zoning / certificate of use allows café at the address", "Miami 21 code"],
  ["location", "Check venting/grease trap feasibility if cooking", "huge buildout cost swing"],
  ["location", "Submit LOI on the top space"],
  ["location", "Lease review by an attorney before signing", "TI allowance, free rent months, personal guarantee caps"],
  // 3 · Permits & licenses
  ["permits", "City of Miami Certificate of Use + Business Tax Receipt (BTR)"],
  ["permits", "Miami-Dade BTR (county, on top of city)"],
  ["permits", "DBPR food service license", "state level — needed before opening"],
  ["permits", "Florida DOR sales tax registration"],
  ["permits", "Health inspection scheduling + food manager certification"],
  ["permits", "Building permits for buildout (through GC)"],
  // 4 · Buildout
  ["buildout", "Hire architect for floor plan + permit drawings"],
  ["buildout", "Get 3 GC bids for the buildout"],
  ["buildout", "Plumbing: 3-compartment sink, mop sink, grease trap, water filtration"],
  ["buildout", "Electrical: dedicated circuits for espresso machine + panel capacity check"],
  ["buildout", "ADA compliance: bathroom, counter heights, path of travel"],
  ["buildout", "Counter, millwork, and seating installed"],
  // 5 · Equipment & menu
  ["equipment", "Choose coffee roaster + lock wholesale pricing", "vendors tab"],
  ["equipment", "Espresso machine + grinders (buy vs lease)", "La Marzocco/Slayer lease ≈ $300-500/mo"],
  ["equipment", "Refrigeration, ice machine, dishwasher"],
  ["equipment", "POS system + payments", "Square/Toast"],
  ["equipment", "Finalize menu + pricing", "target COGS ≤ 30%"],
  ["equipment", "Smallwares, cups, packaging order"],
  // 6 · People & systems
  ["people", "Hire head barista / shift leads"],
  ["people", "Payroll setup (Gusto or similar) + workers comp"],
  ["people", "Training week: drinks, POS, opening/closing checklists"],
  ["people", "Instagram + Google Business Profile live", "start posting during buildout"],
  // 7 · Launch
  ["launch", "Pass final health inspection"],
  ["launch", "Friends & family soft open (2-3 days)"],
  ["launch", "Fix list from soft open"],
  ["launch", "Grand opening + neighborhood push"],
];

const BUDGET: [category: string, label: string, planned: number][] = [
  ["deposits", "Security deposit (2-3 months)", 30000],
  ["deposits", "First + last month rent", 24000],
  ["buildout", "Construction / GC (net of TI allowance)", 120000],
  ["buildout", "Architect + engineering + permit fees", 15000],
  ["equipment", "Espresso machine + grinders", 25000],
  ["equipment", "Refrigeration, ice, dishwasher", 18000],
  ["equipment", "POS, furniture, smallwares, signage", 22000],
  ["fees", "LLC, licenses, legal (lease review), insurance yr 1", 12000],
  ["opening", "Branding, website, opening marketing", 8000],
  ["opening", "Initial inventory (beans, milk, packaging)", 6000],
  ["working_capital", "Working capital (first 4-6 months cushion)", 60000],
];

const VENDORS: [name: string, type: string, notes: string][] = [
  ["Panther Coffee", "roaster", "Wynwood local — wholesale program, strong brand fit"],
  ["Per'La Specialty Roasters", "roaster", "Miami roaster, wholesale + training support"],
  ["La Marzocco USA", "espresso", "Linea PB / KB90 — ask about leasing"],
  ["Square for Restaurants", "pos", "fast setup; compare with Toast"],
];

async function main() {
  const [t, b, v] = await Promise.all([
    db.select().from(tasks),
    db.select().from(budgetItems),
    db.select().from(vendors),
  ]);
  if (t.length === 0) {
    await db.insert(tasks).values(
      ROADMAP.map(([phase, title, notes], i) => ({
        phase,
        title,
        notes: notes ?? "",
        sort: i,
      })),
    );
    console.log(`seeded ${ROADMAP.length} roadmap tasks`);
  } else console.log("tasks already seeded, skipping");

  if (b.length === 0) {
    await db.insert(budgetItems).values(
      BUDGET.map(([category, label, planned]) => ({ category, label, planned })),
    );
    console.log(`seeded ${BUDGET.length} budget lines`);
  } else console.log("budget already seeded, skipping");

  if (v.length === 0) {
    await db.insert(vendors).values(
      VENDORS.map(([name, type, notes]) => ({ name, type, notes })),
    );
    console.log(`seeded ${VENDORS.length} vendors`);
  } else console.log("vendors already seeded, skipping");
}

main().then(() => process.exit(0));
