import "dotenv/config";

import { googleMailboxProvider } from "../src/features/orders/providers/google-provider";
import { microsoftMailboxProvider } from "../src/features/orders/providers/microsoft-provider";
import { runMailboxWorker } from "../src/features/orders/services/run-mailbox-worker";
import { getDatabasePool } from "../src/server/database";

async function main(): Promise<void> {
  try {
    const processed = await runMailboxWorker({
      providers: {
        google: googleMailboxProvider,
        microsoft: microsoftMailboxProvider,
      },
    });
    console.log(`Mailbox worker processed ${processed} attempt(s).`);
  } finally {
    await getDatabasePool().end();
  }
}

main().catch(() => {
  console.error("Mailbox worker failed.");
  process.exitCode = 1;
});
