# Docker Rules

- `docker-compose.yml` is for local PostgreSQL development only. Use a named volume and health check so the app and worker can wait for the database.
- Keep default credentials local and clearly documented; do not reuse them for hosted databases.
- Document how to start/stop the database and how to reset test data without deleting unrelated volumes.
