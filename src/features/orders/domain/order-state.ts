export const ORDER_STATUSES = [
  'PENDING',
  'PROVISIONING',
  'ACTIVE',
  'FAILED',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type MailboxStatus = OrderStatus;

export type TransitionResult<Status extends string> =
  | { ok: true; status: Status }
  | { ok: false; status: Status; error: 'INVALID_TRANSITION' };

export interface OrderProgress {
  status: OrderStatus;
  totalMailboxes: number;
  readyMailboxes: number;
  hasPartialReadiness: boolean;
}

const orderTransitions: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ['PROVISIONING'],
  PROVISIONING: ['ACTIVE', 'FAILED'],
  ACTIVE: [],
  FAILED: ['PENDING'],
};

const mailboxTransitions: Record<MailboxStatus, readonly MailboxStatus[]> = {
  PENDING: ['PROVISIONING'],
  PROVISIONING: ['ACTIVE', 'FAILED'],
  ACTIVE: [],
  FAILED: ['PENDING'],
};

/**
 * Moves an order only along the supported lifecycle, including admin retry from FAILED.
 * Rejected transitions return the original status so callers cannot accidentally apply them.
 */
export function transitionOrderStatus(
  current: OrderStatus,
  next: OrderStatus,
): TransitionResult<OrderStatus> {
  return transition(current, next, orderTransitions);
}

/**
 * Moves one mailbox through provisioning; FAILED can return to PENDING for an order retry.
 * Active mailboxes stay active when another mailbox in the same order fails.
 */
export function transitionMailboxStatus(
  current: MailboxStatus,
  next: MailboxStatus,
): TransitionResult<MailboxStatus> {
  return transition(current, next, mailboxTransitions);
}

/**
 * Summarizes mailbox progress while preserving failure on the parent order.
 * A partial result can still show ready mailboxes even when another mailbox failed.
 */
export function summarizeOrderProgress(
  mailboxStatuses: readonly MailboxStatus[],
): OrderProgress {
  const totalMailboxes = mailboxStatuses.length;
  const readyMailboxes = mailboxStatuses.filter((status) => status === 'ACTIVE').length;
  const hasFailure = mailboxStatuses.includes('FAILED');
  const allPending = totalMailboxes === 0 || mailboxStatuses.every((status) => status === 'PENDING');

  let status: OrderStatus;
  if (hasFailure) {
    status = 'FAILED';
  } else if (readyMailboxes === totalMailboxes && totalMailboxes > 0) {
    status = 'ACTIVE';
  } else if (allPending) {
    status = 'PENDING';
  } else {
    status = 'PROVISIONING';
  }

  return {
    status,
    totalMailboxes,
    readyMailboxes,
    hasPartialReadiness: readyMailboxes > 0 && readyMailboxes < totalMailboxes,
  };
}

function transition<Status extends string>(
  current: Status,
  next: Status,
  allowedTransitions: Readonly<Record<Status, readonly Status[]>>,
): TransitionResult<Status> {
  if (allowedTransitions[current].includes(next)) {
    return { ok: true, status: next };
  }

  return { ok: false, status: current, error: 'INVALID_TRANSITION' };
}
