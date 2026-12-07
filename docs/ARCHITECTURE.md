# Architecture

The app uses Next.js App Router, strict TypeScript, PostgreSQL, and Drizzle. `src/app/` owns URLs and composes server-rendered feature views. The `next.config.ts` does not enable Cache Components; authenticated database reads and order progress remain request-time data.

## Patterns in use

### Server-first App Router and feature slices

Pages and layouts are Server Components. They resolve route parameters, load feature queries, and compose components from `src/features/`. Client Components are kept at interaction points such as the order form, retry confirmation, and progress indicators. This keeps session checks and database access on the server; making whole pages Client Components was rejected because it would move those boundaries into browser code.

### Service layer and data access layer

Feature actions validate input and map results to client-safe responses. Services resolve the current user and role and orchestrate each use case. Server-only DAL modules in `src/dal/` own Drizzle queries, transactions, ownership scoping, and safe DTOs. For example, order creation lives in `src/features/orders/services/create-order.ts` and `src/dal/orders.ts`; admin retry uses `src/features/orders/services/retry-failed-mailboxes.ts` and `src/dal/admin-retries.ts`. Keeping ORM operations out of route handlers and components makes authorization and transaction boundaries reviewable.

### Order and mailbox state machine

`src/features/orders/domain/order-state.ts` defines the allowed transitions without React, Next.js, or persistence imports. Both orders and mailboxes move from `PENDING` to `PROVISIONING`, then to `ACTIVE` or `FAILED`; an admin retry may move a failed item back to `PENDING`. Order status is rolled up from mailbox states, so ready counts can show partial success while the order stays `FAILED`. Explicit transition tables and unit tests were chosen over event-sourced current state because this workflow has a short lifecycle and the audit table already preserves history.

### Idempotent order creation

The creation form generates a key per intentional submission. `src/dal/orders.ts` stores a unique customer/key record and order payload hash in the same transaction as the order, mailboxes, and first audit event. Replaying a key with the same payload returns the existing order; changing the payload is rejected. A database lock and unique constraint were chosen over an in-memory duplicate check, which could race across app processes.

### Provider Strategy and durable worker queue

The `MailboxProvider` contract in `src/features/orders/providers/provider.ts` is implemented by mock Google and Microsoft adapters. `src/features/orders/services/run-mailbox-worker.ts` selects the adapter and processes eligible mailbox items; it does not contain provider-specific branches. The Strategy pattern keeps those adapters interchangeable, while injected random and delay functions make tests deterministic.

Mailbox work state is stored with each mailbox row in PostgreSQL. `src/dal/mailbox-work.ts` claims eligible work with row locking and `SKIP LOCKED`, then uses a claim token and lease expiry so concurrent worker runs do not duplicate an attempt and interrupted claims can recover. The worker automatically retries a provider failure once. A durable database queue was chosen over an in-memory queue because work must survive process restarts and multiple runs.

### Admin retry and audit history

`src/features/orders/actions/retry-order.ts` validates the order ID and checks the current admin session. The service repeats the role check; `src/dal/admin-retries.ts` locks the order, permits only `FAILED → PENDING`, returns failed mailboxes to the queue with a fresh retry allowance, and keeps active mailboxes unchanged. Order, mailbox, and admin retry audit events are written in the same transaction as the status change. A relational audit table was chosen over event sourcing: it records who changed a status and when without requiring event replay to reconstruct current state.

### Authentication and ownership

Passwords use salted scrypt digests. `src/server/auth/session.ts` stores an opaque random cookie token whose hash and expiry live in PostgreSQL. Services resolve identity and role from that session; client input never supplies the caller ID. Customer reads are scoped by the session's customer ID in the DAL, while admin-only operations check the stored role. A user identity signed only into a cookie was rejected because database sessions can be revoked and role changes are read on the next request.

### Progress polling

The detail page remains server-rendered for its initial read. `src/app/api/orders/[orderId]/status/route.ts` validates and authorizes status requests, then calls a feature query for a minimal fresh DTO. `use-order-progress.ts` polls every three seconds while provisioning continues and keeps the last result during temporary failures. Order lists use `use-order-list-polling.ts` to refresh every ten seconds only while at least one order is in progress. Small client hooks own this timing behavior; route pages do not contain effects or polling logic.

## Feature boundaries

- `src/app/`: App Router pages and HTTP adapters.
- `src/features/auth/`: sign-in/out actions and presentation.
- `src/features/orders/actions/`, `components/`, `domain/`, `hooks/`, `providers/`, `queries/`, `schemas/`, and `services/`: feature-owned validation, use cases, UI, and client workflows.
- `src/dal/`: server-only Drizzle persistence and safe DTO mapping.
- `src/server/`: database pool, session, and password primitives.
- `drizzle/`: versioned PostgreSQL migrations.

## Rejected alternatives

- In-memory queue: cannot recover work after a process restart or coordinate multiple worker runs.
- Event sourcing: adds replay and projection complexity for a small fixed workflow; transactional audit rows already provide the required timeline.
- ORM access in routes/components: would mix persistence with HTTP or presentation and make caller scoping harder to verify.
