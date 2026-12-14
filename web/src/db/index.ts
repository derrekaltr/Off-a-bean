import { drizzle as neonDrizzle } from "drizzle-orm/neon-http";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

function createDb(): Db {
  if (process.env.DATABASE_URL) {
    return neonDrizzle(process.env.DATABASE_URL, { schema }) as unknown as Db;
  }
  // Local dev fallback: embedded Postgres (PGlite), zero setup required.
  /* eslint-disable @typescript-eslint/no-require-imports */
  const { PGlite } = require("@electric-sql/pglite");
  const { drizzle: pgliteDrizzle } = require("drizzle-orm/pglite");
  /* eslint-enable @typescript-eslint/no-require-imports */
  const client = new PGlite(".data/pglite");
  return pgliteDrizzle(client, { schema }) as unknown as Db;
}

// Cached on globalThis so dev hot reloads and separate route-handler module
// graphs share one PGlite instance (same reasoning as the gosip baseline).
const globalForDb = globalThis as unknown as { __oabDb?: Db };

export const db: Db = globalForDb.__oabDb ?? createDb();
globalForDb.__oabDb = db;
