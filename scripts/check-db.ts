import "dotenv/config";

import { sql } from "drizzle-orm";

import { getDatabase, getDatabasePool } from "../src/server/database";

async function main(): Promise<void> {
  try {
    await getDatabase().execute(sql`select 1`);
    console.log("PostgreSQL connection succeeded.");
  } finally {
    await getDatabasePool().end();
  }
}

main().catch((error: unknown) => {
  console.error("PostgreSQL connection check failed.");
  console.error(error);
  process.exitCode = 1;
});
