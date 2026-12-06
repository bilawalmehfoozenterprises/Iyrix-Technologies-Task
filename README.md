# Mailbox Order Manager

Internal order management app built with Next.js App Router, strict TypeScript, PostgreSQL, and Drizzle ORM.

Demo video: not recorded yet; the customer and admin workflows are still under development.

## Local setup

Requirements: Node.js 20.9 or newer, npm, and Docker Compose.

```sh
cp .env.example .env
npm ci
docker compose up -d db
npm run db:migrate
npm run db:seed
npm run db:check
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The Compose health check reports when PostgreSQL is ready. The checked-in `.env.example` credentials are for local development only; use separate credentials for any hosted database.

## Database commands

- `docker compose up -d db` starts local PostgreSQL with a named volume.
- `npm run db:generate` creates a migration from Drizzle schema changes.
- `npm run db:migrate` applies committed migrations.
- `npm run db:check` checks the configured database connection.
- `docker compose down` stops PostgreSQL and keeps its data.
- `docker compose down -v` resets this Compose project's database volume and its local data.

The bootstrap migration creates the `app` schema. The order schema migration creates users, orders, mailbox items, idempotency records, and audit events there.

The authentication migration adds password hashes and database-backed sessions. Seed two local demo accounts with `npm run db:seed`:

- Customer: `customer@example.com` / `customer1234`
- Admin: `admin@example.com` / `admin1234`

The seed command only accepts a local PostgreSQL hostname and resets these demo passwords each time it runs. Replace them before using any non-demo environment.

Run the focused state machine and provider unit tests with:

```sh
npm test
```

## Current scope

This checkout includes the app and local database foundation, seeded sign-in with role checks, the customer order list, the order and mailbox persistence schema, the pure order state machine, and mock Google and Microsoft provider adapters. The admin order list, order detail, order creation workflow, provisioning worker, and demo video remain future work. No demo video is available yet.
