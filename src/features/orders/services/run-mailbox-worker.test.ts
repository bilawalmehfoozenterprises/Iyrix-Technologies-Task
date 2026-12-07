import assert from "node:assert/strict";
import { test } from "node:test";

import type { ClaimedMailboxWork } from "@/dal/mailbox-work";
import type { MailboxProvider } from "@/features/orders/providers/provider";
import { runMailboxWorker, type MailboxWorkerRepository } from "@/features/orders/services/run-mailbox-worker";

type FakeMailbox = ClaimedMailboxWork & {
  status: "PENDING" | "PROVISIONING" | "ACTIVE" | "FAILED";
  workState: "QUEUED" | "CLAIMED" | "RETRYABLE" | "COMPLETED";
};

class FakeMailboxRepository implements MailboxWorkerRepository {
  readonly mailbox: FakeMailbox = {
    mailboxId: "mailbox-1",
    orderId: "order-1",
    claimToken: "",
    domain: "example.com",
    provider: "GOOGLE",
    attemptCount: 0,
    status: "PENDING",
    workState: "QUEUED",
  };
  readonly transitions: string[] = [];

  async claimNext(): Promise<ClaimedMailboxWork | null> {
    if (this.mailbox.workState === "COMPLETED") return null;
    if (this.mailbox.workState === "CLAIMED") return null;

    this.mailbox.claimToken = `claim-${this.mailbox.attemptCount + 1}`;
    this.mailbox.attemptCount += 1;
    this.mailbox.status = "PROVISIONING";
    this.mailbox.workState = "CLAIMED";
    return { ...this.mailbox };
  }

  async finish(input: { mailboxId: string; claimToken: string; succeeded: boolean }): Promise<boolean> {
    if (input.mailboxId !== this.mailbox.mailboxId || input.claimToken !== this.mailbox.claimToken) return false;

    if (input.succeeded) {
      this.transitions.push("PROVISIONING->ACTIVE");
      this.mailbox.status = "ACTIVE";
      this.mailbox.workState = "COMPLETED";
      return true;
    }

    this.transitions.push("PROVISIONING->FAILED");
    this.mailbox.status = "FAILED";
    if (this.mailbox.attemptCount < 2) {
      this.transitions.push("FAILED->PENDING");
      this.mailbox.status = "PENDING";
      this.mailbox.workState = "RETRYABLE";
    } else {
      this.mailbox.workState = "COMPLETED";
    }
    return true;
  }
}

function providerFor(results: Array<"success" | "failure">, calls: string[]): MailboxProvider {
  return {
    name: "google",
    async provisionMailbox({ mailboxId }) {
      calls.push(mailboxId);
      const result = results.shift();
      if (result === "failure") throw new Error("deterministic provider failure");
    },
  };
}

test("processes a successful mailbox once and a second worker run skips it", async () => {
  const repository = new FakeMailboxRepository();
  const calls: string[] = [];
  const providers = {
    google: providerFor(["success"], calls),
    microsoft: providerFor([], calls),
  };

  assert.equal(await runMailboxWorker({ repository, providers }), 1);
  assert.equal(await runMailboxWorker({ repository, providers }), 0);
  assert.equal(repository.mailbox.status, "ACTIVE");
  assert.deepEqual(repository.transitions, ["PROVISIONING->ACTIVE"]);
  assert.deepEqual(calls, ["mailbox-1"]);
});

test("retries a failed first provider call once and records both mailbox transitions", async () => {
  const repository = new FakeMailboxRepository();
  const calls: string[] = [];
  const providers = {
    google: providerFor(["failure", "success"], calls),
    microsoft: providerFor([], calls),
  };

  assert.equal(await runMailboxWorker({ repository, providers }), 2);
  assert.equal(repository.mailbox.status, "ACTIVE");
  assert.equal(repository.mailbox.attemptCount, 2);
  assert.deepEqual(repository.transitions, [
    "PROVISIONING->FAILED",
    "FAILED->PENDING",
    "PROVISIONING->ACTIVE",
  ]);
  assert.equal(calls.length, 2);
});

test("leaves a mailbox failed after the one automatic retry also fails", async () => {
  const repository = new FakeMailboxRepository();
  const calls: string[] = [];
  const providers = {
    google: providerFor(["failure", "failure"], calls),
    microsoft: providerFor([], calls),
  };

  assert.equal(await runMailboxWorker({ repository, providers }), 2);
  assert.equal(repository.mailbox.status, "FAILED");
  assert.equal(repository.mailbox.workState, "COMPLETED");
  assert.deepEqual(repository.transitions, [
    "PROVISIONING->FAILED",
    "FAILED->PENDING",
    "PROVISIONING->FAILED",
  ]);
});

test("does not finish work when another worker has replaced its claim token", async () => {
  const repository = new FakeMailboxRepository();
  await repository.claimNext();
  const accepted = await repository.finish({
    mailboxId: repository.mailbox.mailboxId,
    claimToken: "expired-claim",
    succeeded: true,
  });

  assert.equal(accepted, false);
  assert.equal(repository.mailbox.status, "PROVISIONING");
});
