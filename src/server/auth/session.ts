import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

import {
  createUserSession,
  deleteUserSession,
  findActiveUserSession,
} from "@/dal/auth";

const COOKIE_NAME = "mailbox_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8;
const TOKEN_PATTERN = /^[\da-f]{64}$/i;

type Role = "CUSTOMER" | "ADMIN";

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Creates a browser session whose random token is only stored as a hash in PostgreSQL.
 * A copied database cannot be used to replay the browser's session cookie.
 */
export async function startSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);

  await createUserSession(userId, hashToken(token), expiresAt);
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function revokeCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token && TOKEN_PATTERN.test(token)) await deleteUserSession(hashToken(token));
  cookieStore.delete(COOKIE_NAME);
}

/**
 * Resolves the caller from a live database session on every server request.
 * The role and ID never come from form fields or client-visible session data.
 */
export async function getCurrentCaller() {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token || !TOKEN_PATTERN.test(token)) return null;

  return findActiveUserSession(hashToken(token), new Date());
}

export async function requireCaller() {
  const caller = await getCurrentCaller();
  if (!caller) redirect("/sign-in");
  return caller;
}

export async function requireRole(role: Role) {
  const caller = await requireCaller();
  if (caller.role !== role) notFound();
  return caller;
}

export function orderListPath(role: Role): string {
  return role === "ADMIN" ? "/admin/orders" : "/customer/orders";
}
