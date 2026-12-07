import { spawnSync } from "node:child_process";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  console.error("Set TEST_DATABASE_URL to an isolated local PostgreSQL database whose name ends in _test.");
  process.exit(1);
}

let databaseUrl;
try {
  databaseUrl = new URL(testDatabaseUrl);
} catch {
  console.error("TEST_DATABASE_URL must be a valid PostgreSQL URL.");
  process.exit(1);
}

const databaseName = decodeURIComponent(databaseUrl.pathname.slice(1));
if (!databaseUrl.hostname || !["localhost", "127.0.0.1", "::1"].includes(databaseUrl.hostname) || !databaseName.endsWith("_test")) {
  console.error("Integration tests may only migrate a local PostgreSQL database whose name ends in _test.");
  process.exit(1);
}

const environment = { ...process.env, DATABASE_URL: testDatabaseUrl };
const migration = spawnSync("npm", ["run", "db:migrate"], { env: environment, stdio: "inherit" });
if (migration.status !== 0) process.exit(migration.status ?? 1);

const test = spawnSync(process.execPath, [
  "--conditions=react-server",
  "--import",
  "tsx",
  "--test",
  "--test-concurrency=1",
  "src/features/orders/services/create-order.integration.test.ts",
  "src/features/orders/services/retry-failed-mailboxes.integration.test.ts",
  "src/features/orders/services/mailbox-worker.integration.test.ts",
], { env: environment, stdio: "inherit" });
process.exit(test.status ?? 1);
