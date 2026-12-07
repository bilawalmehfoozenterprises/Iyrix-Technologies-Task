import "server-only";

import { claimNextMailboxWork, finishMailboxWork, type ClaimedMailboxWork } from "@/dal/mailbox-work";
import type { MailboxProvider } from "@/features/orders/providers/provider";

export interface MailboxWorkerRepository {
  claimNext(): Promise<ClaimedMailboxWork | null>;
  finish(input: { mailboxId: string; claimToken: string; succeeded: boolean }): Promise<boolean>;
}

export type MailboxWorkerProviders = {
  google: MailboxProvider;
  microsoft: MailboxProvider;
};

export type RunMailboxWorkerInput = {
  repository?: MailboxWorkerRepository;
  providers: MailboxWorkerProviders;
  maxItems?: number;
};

/**
 * Runs eligible mailbox work one item at a time until the queue is empty or the batch ends.
 * The database grants each item to only one worker, and a failed first call is queued once
 * more by the DAL before this loop asks for the next item.
 */
export async function runMailboxWorker({
  repository = databaseRepository,
  providers,
  maxItems = Number.POSITIVE_INFINITY,
}: RunMailboxWorkerInput): Promise<number> {
  let processed = 0;

  while (processed < maxItems) {
    const work = await repository.claimNext();
    if (!work) break;
    await processClaimedMailbox(work, repository, providers);
    processed += 1;
  }

  return processed;
}

async function processClaimedMailbox(
  work: ClaimedMailboxWork,
  repository: MailboxWorkerRepository,
  providers: MailboxWorkerProviders,
): Promise<void> {
  const provider = work.provider === "GOOGLE" ? providers.google : providers.microsoft;
  let succeeded = true;

  try {
    await provider.provisionMailbox({ mailboxId: work.mailboxId, domain: work.domain });
  } catch {
    succeeded = false;
  }

  await repository.finish({
    mailboxId: work.mailboxId,
    claimToken: work.claimToken,
    succeeded,
  });
}

const databaseRepository: MailboxWorkerRepository = {
  claimNext: claimNextMailboxWork,
  finish: finishMailboxWork,
};
