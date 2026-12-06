import assert from "node:assert/strict";
import test from "node:test";

import { createOrderSchema } from "./create-order";

const validInput = {
  domain: "example.com",
  provider: "google",
  mailboxCount: 1,
  idempotencyKey: "123e4567-e89b-42d3-a456-426614174000",
};

test("normalizes a domain and subdomain before saving", () => {
  const parsed = createOrderSchema.parse({ ...validInput, domain: "  Mail.Example.COM  " });
  assert.equal(parsed.domain, "mail.example.com");
});

test("rejects URLs, email addresses, paths, and malformed domains", () => {
  for (const domain of ["https://example.com", "person@example.com", "example.com/path", "example..com"]) {
    assert.equal(createOrderSchema.safeParse({ ...validInput, domain }).success, false, domain);
  }
});

test("accepts only an explicit supported provider and integer mailbox counts from one to fifty", () => {
  for (const provider of ["google", "microsoft"]) {
    assert.equal(createOrderSchema.safeParse({ ...validInput, provider }).success, true);
  }
  for (const provider of ["", "other", "GOOGLE"]) {
    assert.equal(createOrderSchema.safeParse({ ...validInput, provider }).success, false);
  }
  for (const mailboxCount of [1, 50]) {
    assert.equal(createOrderSchema.safeParse({ ...validInput, mailboxCount }).success, true);
  }
  for (const mailboxCount of [0, 51, 1.5]) {
    assert.equal(createOrderSchema.safeParse({ ...validInput, mailboxCount }).success, false);
  }
});

test("requires a UUID-shaped idempotency key", () => {
  assert.equal(createOrderSchema.safeParse({ ...validInput, idempotencyKey: "not-a-key" }).success, false);
});
