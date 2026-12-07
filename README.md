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

To run the order creation and admin retry integration tests against a separate local PostgreSQL database, create it once and point `TEST_DATABASE_URL` at it:

```sh
docker compose exec db createdb -U mailbox mailbox_order_manager_test
TEST_DATABASE_URL=postgresql://mailbox:mailbox_local_only@localhost:5432/mailbox_order_manager_test npm run test:integration
```

The integration command refuses remote hosts and database names that do not end in `_test`. It applies the committed Drizzle migrations to that database before exercising order creation and admin retry through the DAL.

## Current scope

This checkout includes the app and local database foundation, seeded sign-in with role checks, the customer order list, responsive new-order sheet, validated idempotent order creation, admin order list, role-aware order detail, the order and mailbox persistence schema, the pure order state machine, and mock Google and Microsoft provider adapters. The provisioning worker and demo video remain future work.
