import "server-only";

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

type DatabaseGlobal = typeof globalThis & { mailboxOrderManagerPool?: Pool };

const databaseGlobal = globalThis as DatabaseGlobal;

/**
 * Reuse one PostgreSQL connection pool during local hot reloads.
 * This avoids opening a fresh set of database connections after every edit.
 */
export function getDatabasePool(): Pool {
  let pool = databaseGlobal.mailboxOrderManagerPool;

  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is required to connect to PostgreSQL.");
    }

    pool = new Pool({ connectionString });
    databaseGlobal.mailboxOrderManagerPool = pool;
  }

  return pool;
}

export function getDatabase() {
  return drizzle({ client: getDatabasePool() });
}
