import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/** Opening roadmap tasks, grouped into phases. */
export const tasks = pgTable("tasks", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  phase: text("phase").notNull(), // formation | location | permits | buildout | equipment | people | launch
  status: text("status").notNull().default("todo"), // todo | doing | done | blocked
  owner: text("owner").default(""),
  due: text("due").default(""), // YYYY-MM-DD, free-form ok
  notes: text("notes").default(""),
  sort: integer("sort").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const budgetItems = pgTable("budget_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  category: text("category").notNull(), // buildout | equipment | deposits | fees | opening | working_capital
  label: text("label").notNull(),
  planned: doublePrecision("planned").notNull().default(0),
  actual: doublePrecision("actual").notNull().default(0),
  status: text("status").notNull().default("estimate"), // estimate | committed | paid
  notes: text("notes").default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const vendors = pgTable("vendors", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // roaster | espresso | contractor | pos | furniture | signage | other
  stage: text("stage").notNull().default("researching"), // researching | contacted | quoted | selected | passed
  contact: text("contact").default(""),
  quote: doublePrecision("quote"),
  url: text("url").default(""),
  notes: text("notes").default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const decisions = pgTable("decisions", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  decision: text("decision").notNull(),
  context: text("context").default(""),
  decidedBy: text("decided_by").default(""),
  links: text("links").default(""), // newline-separated URLs
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/** Listings mirrored from the site-hunt scanner on the Mac. */
export const listings = pgTable("listings", {
  dedupeKey: text("dedupe_key").primaryKey(),
  source: text("source").notNull(),
  title: text("title").default(""),
  address: text("address").default(""),
  neighborhood: text("neighborhood").default(""),
  street: text("street").default(""), // street segment key (streets table)
  sqftMin: doublePrecision("sqft_min"),
  sqftMax: doublePrecision("sqft_max"),
  ratePsfYr: doublePrecision("rate_psf_yr"),
  priceDisplay: text("price_display").default(""),
  sqftDisplay: text("sqft_display").default(""),
  monthly: doublePrecision("monthly"),
  url: text("url").default(""),
  photoUrl: text("photo_url").default(""),
  advice: jsonb("advice"),
  active: boolean("active").notNull().default(true),
  firstSeen: timestamp("first_seen").defaultNow().notNull(),
  lastSeen: timestamp("last_seen").defaultNow().notNull(),
});

/** Call recordings: audio dropped by partners, transcribed by the Mac worker. */
export const recordings = pgTable("recordings", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  uploadedBy: text("uploaded_by").default(""),
  audioUrl: text("audio_url").default(""), // Vercel Blob URL ("" = pasted transcript)
  // uploaded -> transcribing -> transcribed -> digested  (| failed)
  status: text("status").notNull().default("uploaded"),
  transcript: text("transcript").default(""),
  digest: text("digest").default(""), // markdown: gist / decisions / action items
  error: text("error").default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** Mikaela's content calendar: the build-and-open storyline. */
export const contentItems = pgTable("content_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  week: integer("week").notNull().default(1), // 1-12 (first 3 months)
  platform: text("platform").notNull().default("reel"), // reel|tiktok|story|post|series
  hook: text("hook").notNull(), // the title/hook line
  concept: text("concept").default(""), // what the piece actually is
  status: text("status").notNull().default("idea"), // idea|scripted|shot|posted
  owner: text("owner").default("Mikaela"),
  sort: integer("sort").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/** Street foot-traffic reports, pushed by the Mac's streetpulse worker. */
export const streets = pgTable("streets", {
  key: text("key").primaryKey(),
  label: text("label").notNull(),
  brief: text("brief").default(""), // advisor's qualitative street brief (md)
  // { week: 7x24 busyness 0-100, venues, morning_score, evening_score,
  //   weekend_ratio } — null until BestTime data flows
  profile: jsonb("profile"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** The Brain: dumped knowledge (audio/PDF/docs/sheets/text) that updates
 *  the rest of the platform via applied proposals + advisor context. */
export const brainItems = pgTable("brain_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  description: text("description").default(""), // "what this is", from the uploader
  kind: text("kind").notNull().default("text"), // audio|pdf|doc|sheet|text|link
  fileUrl: text("file_url").default(""), // Vercel Blob ("" for pasted text)
  uploadedBy: text("uploaded_by").default(""),
  // uploaded -> extracting -> extracted -> processed | failed
  status: text("status").notNull().default("uploaded"),
  extractedText: text("extracted_text").default(""),
  summary: text("summary").default(""), // advisor's digest (markdown)
  // [{type: add_task|add_budget_item|add_vendor|log_decision|note,
  //   payload: {...}, rationale, applied: bool}]
  proposals: jsonb("proposals"),
  error: text("error").default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** Cached advisor notes per module. */
export const advisorNotes = pgTable("advisor_notes", {
  id: uuid("id").defaultRandom().primaryKey(),
  scope: text("scope").notNull(), // pulse | roadmap | budget | vendors | decisions
  body: text("body").notNull(), // markdown
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Task = typeof tasks.$inferSelect;
export type BudgetItem = typeof budgetItems.$inferSelect;
export type Vendor = typeof vendors.$inferSelect;
export type Decision = typeof decisions.$inferSelect;
export type ListingRow = typeof listings.$inferSelect;
export type Recording = typeof recordings.$inferSelect;
export type AdvisorNote = typeof advisorNotes.$inferSelect;
