import "server-only";

import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SALT_BYTES = 16;
const KEY_BYTES = 32;

/**
 * Stores a salted password digest so the database never needs the user's password.
 * A fresh salt makes matching passwords produce different stored values.
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(SALT_BYTES).toString("hex");
  const digest = scryptSync(password, salt, KEY_BYTES).toString("hex");

  return `scrypt$${salt}$${digest}`;
}

/**
 * Checks a supplied password without revealing whether a user's email exists.
 * The stored digest is compared in constant time to avoid leaking matching bytes.
 */
export function verifyPassword(password: string, passwordHash: string | null): boolean {
  if (!passwordHash) return false;

  const [algorithm, salt, expectedHex, extra] = passwordHash.split("$");
  if (
    algorithm !== "scrypt" ||
    !salt ||
    !expectedHex ||
    extra !== undefined ||
    !/^[\da-f]{32}$/i.test(salt) ||
    !/^[\da-f]{64}$/i.test(expectedHex)
  ) {
    return false;
  }

  const expected = Buffer.from(expectedHex, "hex");
  const actual = scryptSync(password, salt, KEY_BYTES);
  return timingSafeEqual(actual, expected);
}
