import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createMockMailboxProvider } from './mock-provider';
import { MailboxProviderError } from './provider';

describe('mock mailbox providers', () => {
  it('can complete deterministically without waiting or randomness', async () => {
    let waitedFor: number | undefined;

    const provider = createMockMailboxProvider('google', {
      delayMs: 3_000,
      sleep: async (milliseconds) => {
        waitedFor = milliseconds;
      },
      random: () => 0.99,
    });

    await provider.provisionMailbox({ mailboxId: 'mailbox-1', domain: 'example.com' });

    assert.equal(provider.name, 'google');
    assert.equal(waitedFor, 3_000);
  });

  it('can report a deterministic provider failure without a real delay', async () => {
    const provider = createMockMailboxProvider('microsoft', {
      sleep: async () => undefined,
      random: () => 0,
    });

    await assert.rejects(
      provider.provisionMailbox({ mailboxId: 'mailbox-2', domain: 'example.com' }),
      MailboxProviderError,
    );
  });
});
