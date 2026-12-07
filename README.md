# Mailbox Order Manager

- **Project demo:** [Watch the project demo](https://drive.google.com/file/d/1ZxsAg4ffmI5WBvEiNyJV49u_qfCqYQL5/view?usp=sharing)
- **Interview day:** [How I work with AI](https://www.loom.com/share/f14a13d09f1a4c04affe027b9ac9972f)

Internal mailbox-order tracking demo built with Next.js App Router, strict TypeScript, PostgreSQL, and Drizzle ORM. Google and Microsoft provisioning are simulated; this app does not create real accounts or deliver credentials.

## Run locally

Requirements: Node.js 20.9 or newer, npm, and Docker Compose.

```sh
cp .env.example .env
npm ci
docker compose up -d db
npm run db:check
npm run db:migrate
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The Compose health check reports when PostgreSQL is ready. `.env.example` contains local-only database credentials; do not reuse them for a hosted database.

Sign in with either seeded account:

- Customer: `customer@example.com` / `customer1234`
- Admin: `admin@example.com` / `admin1234`

The seed script refuses a non-local database host and resets these demo passwords whenever it runs.

## Process mailbox orders

After a customer submits an order, run the worker in a second terminal:

```sh
npm run worker
```

The command processes eligible mailbox attempts until the queue is empty, then exits. It may take a few seconds per provider call. The mock providers fail randomly about 20% of the time; a mailbox gets one automatic retry. To process an admin retry, run the worker again after the admin confirms it.

## Database and tests

- `docker compose up -d db` starts local PostgreSQL with a named project volume.
- `npm run db:migrate` applies the committed Drizzle migrations.
- `npm run db:seed` creates or refreshes the local demo users.
- `npm run db:check` checks the configured database connection.
- `docker compose down` stops the database and preserves its data.
- `docker compose down -v` removes this Compose project's local database volume and data.

Run deterministic unit tests with:

```sh
npm test
```

Integration tests use a separate local database whose name ends in `_test`. Create it once, then run:

```sh
docker compose exec db createdb -U mailbox mailbox_order_manager_test
TEST_DATABASE_URL=postgresql://mailbox:mailbox_local_only@localhost:5432/mailbox_order_manager_test npm run test:integration
```

The integration runner checks that `TEST_DATABASE_URL` uses localhost and a database ending in `_test`, applies migrations there, and runs the database-backed tests. To reset only that test database:

```sh
docker compose exec db dropdb --if-exists -U mailbox mailbox_order_manager_test
docker compose exec db createdb -U mailbox mailbox_order_manager_test
```

`npm run lint`, `npm run typecheck`, and `npm run build` run the static checks and production build.

## Known limitations

- Provider calls are mocks; no real Google or Microsoft accounts are created and no mailbox credentials are delivered.
- The worker is a one-shot command. Run it after submitting orders and again after an admin retry; there is no scheduler or hosted deployment.
- Seeded demo passwords are public local-only credentials. Replace them before any non-demo use.
