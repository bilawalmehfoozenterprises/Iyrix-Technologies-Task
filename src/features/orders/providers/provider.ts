import 'server-only';

export type MailboxProviderName = 'google' | 'microsoft';

export interface ProvisionMailboxRequest {
  mailboxId: string;
  domain: string;
}

export interface MailboxProvider {
  readonly name: MailboxProviderName;
  provisionMailbox(request: ProvisionMailboxRequest): Promise<void>;
}

/** Reports a mock provider failure without exposing implementation details to callers. */
export class MailboxProviderError extends Error {
  constructor(provider: MailboxProviderName) {
    super(`${provider} mailbox provider failed`);
    this.name = 'MailboxProviderError';
  }
}
