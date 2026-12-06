# Architecture

This document records patterns implemented so far. Feature-specific patterns will be added as their work items are completed.

## Patterns in use

### App Router with server-first rendering

Next.js URLs and page composition live in `src/app/`. The starter page is a Server Component; client code will be introduced only where an interaction requires it. This keeps database and server configuration out of the browser bundle.

### Data Access Layer boundary

Database schema definitions live in `src/dal/`, while the shared PostgreSQL pool and Drizzle connection live in `src/server/database.ts`. Feature queries and services will call DAL modules rather than importing the ORM client from UI or route files. This keeps SQL and persistence decisions behind a server-only boundary.

### Versioned SQL migrations

Drizzle Kit configuration lives in `drizzle.config.ts`, and committed migrations live in `drizzle/`. The bootstrap migration creates the `app` schema without introducing feature tables. Each later schema change can be reviewed and reproduced from migration history. Applying schema changes only with `drizzle-kit push` was rejected because it does not provide a committed migration history for clean setup and review.

### Order state machine

The order feature uses pure transition rules in `src/features/orders/domain/order-state.ts`. Order and mailbox status changes follow `PENDING → PROVISIONING → ACTIVE` or `FAILED`; a failed order or mailbox can return to `PENDING` for retry. Invalid transitions return the current status unchanged.

Order status is rolled up from mailbox statuses. Any failed mailbox makes the order `FAILED`, even when other mailboxes are active. The progress summary reports ready mailbox count separately so the UI can show partial readiness without mislabeling the order as successful.

This keeps lifecycle rules independent from Next.js, persistence, and provider code. An event-sourced state model was rejected because each order has a short, fixed lifecycle; explicit transition tables are easier to inspect and test while the audit log remains a separate persistence concern.

## Current boundaries

- `src/app/`: Next.js routes, metadata, and page composition.
- `src/features/orders/domain/`: pure order and mailbox status transitions and progress summaries.
- `src/dal/`: ORM schemas and future persistence operations.
- `src/server/`: server-only shared database connection setup.
- `drizzle/`: SQL migration history and snapshots.

Authentication, order persistence and audit history, provider strategies, and the provisioning worker are not implemented yet.
