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

/** Weekly bean program: research-agent candidates + the partner-curated
 *  rotation. One bean is "featured" at a time; archived rows keep their
 *  featuredWeekStart as history. */
export const beans = pgTable("beans", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  roaster: text("roaster").default(""),
  originCountry: text("origin_country").default(""),
  originRegion: text("origin_region").default(""),
  farm: text("farm").default(""), // farm / producer / cooperative
  variety: text("variety").default(""),
  process: text("process").default(""), // washed, natural, honey, anaerobic…
  altitude: text("altitude").default(""), // free text: "1,900–2,100 masl"
  tastingNotes: text("tasting_notes").default(""), // comma-separated
  story: text("story").default(""), // markdown: producer story (flyer body)
  sourceUrl: text("source_url").default(""), // roaster product page (buy beans)
  imageUrl: text("image_url").default(""),
  drinkPrice: doublePrecision("drink_price"), // in-store cup price
  bagPrice: doublePrecision("bag_price"), // retail bag price
  bagSize: text("bag_size").default(""), // "250 g" / "12 oz"
  wholesaleCost: doublePrecision("wholesale_cost"), // our per-bag cost
  status: text("status").notNull().default("candidate"), // candidate | queued | featured | archived | rejected
  featuredWeekStart: text("featured_week_start").default(""), // YYYY-MM-DD (Monday)
  research: jsonb("research"), // { sources: [{url,title}], foundAt, model } — null for manual adds
  addedBy: text("added_by").default(""), // "" = research agent, else partner name
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** Interior design inspiration: AI-scouted candidates, partner mood uploads
 *  and manual adds. Approve/reject votes (plus feedback) on these rows are
 *  the raw data the design taste profile is rebuilt from. */
export const designIdeas = pgTable("design_ideas", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  category: text("category").notNull().default("decor"), // lighting | decor | furniture | material | palette
  description: text("description").default(""),
  whyItFits: text("why_it_fits").default(""), // rationale vs the shop brief + taste (md)
  imageUrl: text("image_url").default(""), // best-effort og:image or Blob URL; "" = placeholder
  imageIsAi: boolean("image_is_ai").notNull().default(false), // true = generated visualization, not the real product
  sourceUrl: text("source_url").default(""), // product/project page ("" ok for uploads)
  tags: text("tags").default(""), // comma-separated
  status: text("status").notNull().default("candidate"), // candidate | approved | rejected
  feedback: text("feedback").default(""), // partner's free-text taste signal
  votedBy: text("voted_by").default(""),
  votedAt: timestamp("voted_at"),
  zone: text("zone").default(""), // entry|counter|seating|walls|lighting|palette|materials (set by board gen)
  source: text("source").notNull().default("ai"), // ai | upload | manual
  research: jsonb("research"), // { sources: [{url,title}], foundAt, model } — null for non-AI
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** Versioned interior concept board: one row per regeneration, latest wins. */
export const designBoards = pgTable("design_boards", {
  id: uuid("id").defaultRandom().primaryKey(),
  version: integer("version").notNull().default(1),
  summary: text("summary").default(""), // one-paragraph concept statement
  body: text("body").notNull(), // full markdown doc assembled from zones
  zones: jsonb("zones"), // [{ key, title, md, ideaIds: string[] }]
  generatedBy: text("generated_by").default(""), // partner name ("" = cron)
  model: text("model").default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/** Cached advisor notes per module. */
export const advisorNotes = pgTable("advisor_notes", {
  id: uuid("id").defaultRandom().primaryKey(),
  scope: text("scope").notNull(), // pulse | roadmap | budget | vendors | decisions | content | beans | weekly | design | design-taste
  body: text("body").notNull(), // markdown
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Task = typeof tasks.$inferSelect;
export type BudgetItem = typeof budgetItems.$inferSelect;
export type Vendor = typeof vendors.$inferSelect;
export type Decision = typeof decisions.$inferSelect;
export type ListingRow = typeof listings.$inferSelect;
export type Recording = typeof recordings.$inferSelect;
export type Bean = typeof beans.$inferSelect;
export type DesignIdea = typeof designIdeas.$inferSelect;
export type DesignBoard = typeof designBoards.$inferSelect;
export type AdvisorNote = typeof advisorNotes.$inferSelect;
