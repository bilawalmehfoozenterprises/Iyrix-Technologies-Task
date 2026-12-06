# Database Rules

- Keep the selected ORM consistent across the Data Access Layer, migrations, and scripts. PostgreSQL schema changes belong in committed migrations.
- All ORM and SQL access belongs in server-only modules under `src/dal/`; use `src/server/` only for shared database connection and environment setup. Feature queries and services call the DAL instead of importing the ORM client.
- Enforce idempotency with a database-backed unique key and transaction-safe conflict handling; application checks alone are insufficient.
- Persist order changes and audit rows in the same transaction so accepted transitions cannot be missing from the audit log.
- Claim pending work with an atomic database operation or lock so concurrent worker runs cannot process the same order.
- Keep DAL modules focused on persistence, authorization scoping, and safe DTOs. Keep use-case sequencing in feature services and business rules in feature domains.
- Run migrations and integration tests only against local/test PostgreSQL.
