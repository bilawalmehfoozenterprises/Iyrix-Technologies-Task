import 'server-only';

import { MailboxProviderError } from './provider';
import type { MailboxProvider, MailboxProviderName } from './provider';

const DEFAULT_DELAY_MS = 3_000;
const FAILURE_PROBABILITY = 0.2;

export interface MockMailboxProviderOptions {
  delayMs?: number;
  sleep?: (milliseconds: number) => Promise<void>;
  random?: () => number;
}

/**
 * Creates a mock adapter that waits and can fail like a provider call.
 * Tests can replace the wait and random source to avoid delays and unpredictable results.
 */
export function createMockMailboxProvider(
  name: MailboxProviderName,
  options: MockMailboxProviderOptions = {},
): MailboxProvider {
  const sleep = options.sleep ?? defaultSleep;
  const delayMs = options.delayMs ?? DEFAULT_DELAY_MS;
  const random = options.random ?? Math.random;

  return {
    name,
    async provisionMailbox() {
      await sleep(delayMs);

      if (random() < FAILURE_PROBABILITY) {
        throw new MailboxProviderError(name);
      }
    },
  };
}

function defaultSleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
