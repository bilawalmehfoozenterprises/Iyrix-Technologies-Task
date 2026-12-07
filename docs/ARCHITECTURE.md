# Architecture

This document records patterns implemented so far. Feature-specific patterns will be added as their work items are completed.

## Patterns in use

### App Router with server-first rendering

Next.js URLs and page composition live in `src/app/`. The starter page is a Server Component; client code will be introduced only where an interaction requires it. This keeps database and server configuration out of the browser bundle.

### Data Access Layer boundary

Database schema definitions and server-only persistence functions live in `src/dal/`, while the shared PostgreSQL pool and Drizzle connection live in `src/server/database.ts`. `src/dal/orders.ts` creates orders, mailbox rows, idempotency records, and the initial audit entry in one transaction; list and detail reads return small DTOs and apply customer ownership filters in SQL. Services establish the caller's identity and role before selecting a customer or admin read scope. Centralizing persistence here keeps SQL and ownership filters out of routes and UI; direct ORM access from feature code was rejected because it would make those boundaries harder to review consistently.

### Customer order-list query

`src/features/orders/queries/customer-order-list.ts` loads the signed-in customer's newest orders through a customer-scoped DAL query. The `/customer/orders` Server Component renders a desktop table or stacked mobile cards, including requested and ready mailbox counts, and preserves the list URL when linking to order detail. The customer list query stays on the server so caller identity and database access never enter the browser bundle; a broad client-side list was rejected because it would expose more order data and duplicate server authorization.

### Order creation service and idempotency

The create-order contract is validated at the Server Action boundary in `src/features/orders/schemas/` and `src/features/orders/actions/`. `src/features/orders/services/create-order.ts` resolves the signed-in customer, normalizes the provider, hashes the normalized order payload, and delegates all writes to the DAL. The database stores a unique customer/key pair in the same transaction as the order, mailbox rows, and first audit event. A repeated key with the same payload returns the original order; a changed payload receives a safe conflict result. The durable uniqueness and transaction lock were selected over an in-memory duplicate check because application-only checks race when submissions arrive together.

### Focused New Order form

The `/customer/orders/new` Server Component verifies the customer role before rendering `src/features/orders/components/new-order-sheet.tsx`. That small Client Component provides the desktop side sheet and mobile bottom sheet; its form state, field errors, submission status, and retry key live in `src/features/orders/hooks/use-create-order-form.ts`. The hook calls the validated Server Action and retains the same key when a lost response could hide a committed order, while changed input receives a fresh key. Keeping the async form workflow in a feature hook leaves the sheet focused on accessible presentation; making the whole route a Client Component was rejected because it would move server-only auth and data boundaries into browser code.

### Admin order-list query and pagination

The admin list is composed by the Server Component in `src/app/admin/orders/page.tsx` and the server-only query in `src/features/orders/queries/admin-order-list.ts`. The query checks the caller's admin role, validates status, provider, and page values from the URL, then passes accepted filters to `listAdminOrders` in the DAL. That read combines status and provider in SQL, orders newest first, returns 20 rows at a time, and includes customer email and each order's active mailbox count. The page renders filters as a GET form without a page field, so applying either filter starts again at page 1; pagination links preserve the selected filters. Desktop shows the controls above the table, while mobile opens them from a Filters disclosure. Keeping query validation and data loading on the server leaves the page and filter form free of client-side persistence logic.

### Admin failed-mailbox retry

The retry Server Action validates the order ID and establishes the admin session before calling `src/features/orders/services/retry-failed-mailboxes.ts`, which checks the role again at the service boundary. `src/dal/admin-retries.ts` locks the order, accepts only the FAILED → PENDING transition, resets only completed FAILED mailbox rows to a fresh queued attempt, and writes the order, mailbox, and admin audit events in the same transaction. The locked parent order prevents two admins from retrying the same failure set at once. Resetting every mailbox was rejected because active mailboxes must remain untouched and must never be provisioned twice.

### Versioned SQL migrations

Drizzle Kit configuration lives in `drizzle.config.ts`, and committed migrations live in `drizzle/`. The bootstrap migration creates the `app` schema without introducing feature tables. Each later schema change can be reviewed and reproduced from migration history. Applying schema changes only with `drizzle-kit push` was rejected because it does not provide a committed migration history for clean setup and review.

### Relational persistence constraints and durable worker claims

The order persistence schema is defined in `src/dal/schema/` and created by `drizzle/0001_order_persistence.sql` inside the existing PostgreSQL `app` schema. Table definitions are split by persistence boundary, with shared enums and schema namespace in their own modules. It includes users, orders, mailbox items, idempotency records, and audit events. Database constraints enforce unique order references, one idempotency key per user, one idempotency record per order, mailbox ordinals, foreign-key ownership, and the mailbox-count range. Drizzle Kit loads the schema modules through a glob in `drizzle.config.ts`.

Mailbox work uses a durable claim state (`QUEUED`, `CLAIMED`, `RETRYABLE`, or `COMPLETED`) with an attempt count, availability time, claim token, and lease expiry. Check constraints keep claim and completion timestamps consistent with the work state. Partial indexes support finding eligible work and expired claims after a worker interruption. A lease-based claim was chosen over an in-memory queue because separate worker runs must recover pending work and avoid claiming the same mailbox concurrently.

Audit rows record order or mailbox status changes with the actor and prior/next status. Mailbox audit rows include a composite foreign key to ensure the mailbox belongs to the recorded order. The relational audit table was chosen over event sourcing: it preserves the required history without making event replay the source of current order state.

### Order state machine

The order feature uses pure transition rules in `src/features/orders/domain/order-state.ts`. Order and mailbox status changes follow `PENDING → PROVISIONING → ACTIVE` or `FAILED`; a failed order or mailbox can return to `PENDING` for retry. Invalid transitions return the current status unchanged.

Order status is rolled up from mailbox statuses. Any failed mailbox makes the order `FAILED`, even when other mailboxes are active. The progress summary reports ready mailbox count separately so the UI can show partial readiness without mislabeling the order as successful.

This keeps lifecycle rules independent from Next.js, persistence, and provider code. An event-sourced state model was rejected because each order has a short, fixed lifecycle; explicit transition tables are easier to inspect and test while the audit log remains a separate persistence concern.

### Provider Strategy and mock adapters

The server-only provider contract lives in `src/features/orders/providers/provider.ts`. Google and Microsoft adapters in the same feature implement that contract through a shared mock factory. A worker can select a provider by order provider name and call the same method; injected delay and random sources make provider behavior deterministic in tests. The Strategy pattern keeps provider-specific behavior behind a common interface. Direct provider branching inside the worker was rejected because it would couple orchestration to each provider and make isolated tests harder.

### Server-managed authentication and role checks

Authentication code lives in `src/features/auth/`, `src/server/auth/`, and `src/dal/auth.ts`. Passwords are stored as salted scrypt digests, and sign-in creates a random opaque cookie token whose hash is saved with an expiry in PostgreSQL. Each protected Server Component or action resolves the current user and role from that database session; client form fields never supply caller identity. `requireRole` applies the admin/customer boundary on protected pages, while issue-owned order services should pass the returned caller ID into scoped DAL functions. A signed user object stored entirely in a cookie was rejected because the database-backed session can be revoked on sign-out and role changes are read on the next request.

The same sign-in form redirects customers to `/customer/orders` and admins to `/admin/orders`. Seeded demo credentials are for the local database only; the seed script refuses non-local hostnames. The customer and admin lists and shared order detail page load through role-checked feature queries.

### Role-aware order detail query and page

The shared `/orders/[orderId]` route is a Server Component that composes `src/features/orders/queries/get-order-detail.ts` with `src/features/orders/components/order-detail.tsx`. The query resolves the caller from the database-backed session, then selects either a customer scope containing that session's user ID or the admin scope after checking the stored role. The DAL applies customer ownership in SQL, so changing the order ID in the URL cannot reveal another customer's record. Missing orders and customer orders outside the caller's scope both lead to the same `notFound()` response.

The page receives a safe detail DTO with mailbox statuses, aggregate ready counts, and audit status transitions and timestamps. Admins also receive the customer email and the email attached to an admin retry event; customer-scoped reads set those identity fields to null. No caller receives worker error strings. The timeline labels mailbox events and shows who retried an order and when. A return link is limited to the matching caller role's local order list path, while preserving that list's query string.

## Current boundaries

- `src/app/`: Next.js routes, metadata, sign-in, role-protected order list entry points, the shared `/orders/[orderId]` detail route, and the `/customer/orders/new` entry point.
- `src/features/auth/`: validated sign-in and sign-out form action plus server-rendered form.
- `src/server/auth/`: password hashing, opaque session cookie lifecycle, and caller/role checks.
- `src/features/orders/queries/`: server-only customer/admin list and order detail queries, including role checks and URL filter validation.
- `src/features/orders/components/`: customer/admin list views, detail summary, mailbox progress, safe status timeline, responsive order-entry sheet, and admin retry confirmation.
- `src/features/orders/domain/`: pure order and mailbox status transitions and progress summaries.
- `src/features/orders/schemas/`, `actions/`, and `services/`: create-order and retry input validation, client-safe Server Action responses, customer/admin authorization, idempotency, and retry workflows.
- `src/features/orders/hooks/` and `components/`: focused customer form and admin retry workflows, responsive order-entry sheet, and order detail presentation.
- `src/features/orders/providers/`: server-only provider contract, mock adapters, and deterministic provider tests.
- `src/dal/`: ORM schemas and server-only order/mailbox persistence operations.
- `src/server/`: server-only shared database connection setup.
- `drizzle/`: SQL migration history and snapshots.

Order and mailbox table definitions, uniqueness rules, audit storage, durable worker claim fields, mock provider strategies, idempotent order creation, the responsive customer order-entry sheet, customer/admin lists, role-aware order detail, order/mailbox DAL operations, and seeded authentication are implemented. Admin retry returns terminally failed mailboxes to the durable worker queue.
