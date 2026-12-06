import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ORDER_STATUSES,
  summarizeOrderProgress,
  transitionMailboxStatus,
  transitionOrderStatus,
  type MailboxStatus,
  type OrderStatus,
} from './order-state.ts';

const validTransitions: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ['PROVISIONING'],
  PROVISIONING: ['ACTIVE', 'FAILED'],
  ACTIVE: [],
  FAILED: ['PENDING'],
};

test('order transitions accept lifecycle steps and retry from FAILED', () => {
  for (const [current, nextStatuses] of Object.entries(validTransitions) as [
    OrderStatus,
    readonly OrderStatus[],
  ][]) {
    for (const next of nextStatuses) {
      assert.deepEqual(transitionOrderStatus(current, next), { ok: true, status: next });
    }
  }
});

test('order transitions reject unsupported steps without changing the status', () => {
  for (const current of ORDER_STATUSES) {
    for (const next of ORDER_STATUSES) {
      if (validTransitions[current].includes(next)) continue;

      assert.deepEqual(transitionOrderStatus(current, next), {
        ok: false,
        status: current,
        error: 'INVALID_TRANSITION',
      });
    }
  }
});

test('mailbox transitions accept lifecycle steps and retry from FAILED', () => {
  const validMailboxTransitions: Record<MailboxStatus, readonly MailboxStatus[]> = {
    PENDING: ['PROVISIONING'],
    PROVISIONING: ['ACTIVE', 'FAILED'],
    ACTIVE: [],
    FAILED: ['PENDING'],
  };

  for (const [current, nextStatuses] of Object.entries(validMailboxTransitions) as [
    MailboxStatus,
    readonly MailboxStatus[],
  ][]) {
    for (const next of nextStatuses) {
      assert.deepEqual(transitionMailboxStatus(current, next), { ok: true, status: next });
    }
  }
});

test('mailbox transitions reject unsupported steps without changing the status', () => {
  for (const current of ORDER_STATUSES) {
    for (const next of ORDER_STATUSES) {
      const isAllowed =
        (current === 'PENDING' && next === 'PROVISIONING') ||
        (current === 'PROVISIONING' && (next === 'ACTIVE' || next === 'FAILED')) ||
        (current === 'FAILED' && next === 'PENDING');

      if (isAllowed) continue;

      assert.deepEqual(transitionMailboxStatus(current, next), {
        ok: false,
        status: current,
        error: 'INVALID_TRANSITION',
      });
    }
  }
});

test('order rollup stays PENDING before provisioning and PROVISIONING until all mailboxes are active', () => {
  assert.deepEqual(summarizeOrderProgress(['PENDING', 'PENDING']), {
    status: 'PENDING',
    totalMailboxes: 2,
    readyMailboxes: 0,
    hasPartialReadiness: false,
  });
  assert.deepEqual(summarizeOrderProgress(['ACTIVE', 'PROVISIONING']), {
    status: 'PROVISIONING',
    totalMailboxes: 2,
    readyMailboxes: 1,
    hasPartialReadiness: true,
  });
  assert.deepEqual(summarizeOrderProgress(['ACTIVE', 'ACTIVE']), {
    status: 'ACTIVE',
    totalMailboxes: 2,
    readyMailboxes: 2,
    hasPartialReadiness: false,
  });
});

test('a failed order retains partial mailbox readiness', () => {
  assert.deepEqual(summarizeOrderProgress(['ACTIVE', 'FAILED', 'PENDING']), {
    status: 'FAILED',
    totalMailboxes: 3,
    readyMailboxes: 1,
    hasPartialReadiness: true,
  });
});

test('empty mailbox lists produce a safe pending summary', () => {
  assert.deepEqual(summarizeOrderProgress([]), {
    status: 'PENDING',
    totalMailboxes: 0,
    readyMailboxes: 0,
    hasPartialReadiness: false,
  });
});
