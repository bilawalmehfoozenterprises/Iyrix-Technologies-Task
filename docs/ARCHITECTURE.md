# Architecture

## Order state machine

The order feature uses a pure state machine in `src/features/orders/domain/order-state.ts`. Order and mailbox status changes are accepted only when they follow the lifecycle: `PENDING → PROVISIONING → ACTIVE` or `FAILED`. A failed order or mailbox can return to `PENDING` for a retry. The transition functions return a result that preserves the current status when a requested step is invalid.

Order status is rolled up from mailbox statuses. Any failed mailbox makes the order `FAILED`, even when other mailboxes are already active. The progress summary reports the ready mailbox count separately, so the UI can show partial readiness without mislabeling the order as successful.

This keeps lifecycle rules independent from Next.js, persistence, and provider code so services and tests can use the same decisions. An event-sourced state model was rejected for this task because each order has a short, fixed lifecycle; explicit transition tables are easier to inspect and test while the audit log remains a separate persistence concern.
