import "dotenv/config";

import { users } from "../src/dal/schema/users";
import { hashPassword } from "../src/server/auth/password";
import { getDatabase, getDatabasePool } from "../src/server/database";

const demoUsers = [
  {
    email: "customer@example.com",
    role: "CUSTOMER" as const,
    password: "customer1234",
  },
  {
    email: "admin@example.com",
    role: "ADMIN" as const,
    password: "admin1234",
  },
];

function requireLocalDatabase(): void {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required.");

  const hostname = new URL(databaseUrl).hostname;
  if (!["localhost", "127.0.0.1", "::1"].includes(hostname)) {
    throw new Error("Seed data may only be written to a local PostgreSQL database.");
  }
}

async function main(): Promise<void> {
  requireLocalDatabase();

  try {
    for (const demoUser of demoUsers) {
      const passwordHash = hashPassword(demoUser.password);
      await getDatabase()
        .insert(users)
        .values({
          email: demoUser.email,
          role: demoUser.role,
          passwordHash,
        })
        .onConflictDoUpdate({
          target: users.email,
          set: {
            role: demoUser.role,
            passwordHash,
            updatedAt: new Date(),
          },
        });
    }
    console.log("Local demo customer and admin accounts are ready.");
  } finally {
    await getDatabasePool().end();
  }
}

main().catch(() => {
  console.error("Could not seed the local demo accounts.");
  process.exitCode = 1;
});
