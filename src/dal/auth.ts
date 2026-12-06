import "server-only";

import { and, eq, gt } from "drizzle-orm";

import { getDatabase } from "@/server/database";
import { sessions } from "./schema/sessions";
import { users } from "./schema/users";

export async function findUserCredentialByEmail(email: string) {
  const [user] = await getDatabase()
    .select({
      id: users.id,
      email: users.email,
      role: users.role,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  return user ?? null;
}

export async function createUserSession(
  userId: string,
  tokenHash: string,
  expiresAt: Date,
): Promise<void> {
  await getDatabase().insert(sessions).values({ userId, tokenHash, expiresAt });
}

export async function findActiveUserSession(tokenHash: string, now: Date) {
  const [session] = await getDatabase()
    .select({
      id: users.id,
      email: users.email,
      role: users.role,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
    .limit(1);

  return session ?? null;
}

export async function deleteUserSession(tokenHash: string): Promise<void> {
  await getDatabase().delete(sessions).where(eq(sessions.tokenHash, tokenHash));
}
