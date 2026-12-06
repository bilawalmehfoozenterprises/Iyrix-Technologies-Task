# Architecture

This document records the architecture that exists in the current implementation. Feature-specific patterns will be added as their work items are completed.

## Patterns in use

### App Router with server-first rendering

Next.js URLs and page composition live in `src/app/`. The starter page is a Server Component; client code will be introduced only where an interaction requires it. This keeps database and server configuration out of the browser bundle.

### Data Access Layer boundary

Database schema definitions live in `src/dal/`, while the shared PostgreSQL pool and Drizzle connection live in `src/server/database.ts`. Future feature queries and services will call DAL modules rather than importing the ORM client from UI or route files. This keeps SQL and persistence decisions behind a server-only boundary.

### Versioned SQL migrations

Drizzle Kit configuration lives in `drizzle.config.ts`, and committed migrations live in `drizzle/`. The bootstrap migration creates the `app` schema without introducing feature tables. Each later schema change can be reviewed and reproduced from migration history.

The rejected alternative is applying schema changes only with `drizzle-kit push`. Push is convenient during experimentation, but it does not provide a committed migration history for clean setup and review.

## Current boundaries

- `src/app/`: Next.js routes, metadata, and page composition.
- `src/dal/`: ORM schemas and future persistence operations.
- `src/server/`: server-only shared database connection setup.
- `drizzle/`: SQL migration history and snapshots.

Authentication, order state transitions, provider strategies, the worker, and audit history are not implemented in this bootstrap issue. Their design patterns will be documented alongside those features.
