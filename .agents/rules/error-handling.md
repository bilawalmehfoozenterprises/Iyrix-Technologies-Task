# Error Handling Rules

- Return the same documented error envelope from every API route/action boundary, with a stable code and safe user-facing message.
- Distinguish validation, authentication, authorization, missing records, invalid state transitions, idempotency conflicts, and unexpected failures.
- Do not expose stack traces, SQL, secrets, provider credentials, or raw exception messages to clients.
- Log unexpected failures with a request/order correlation ID and safe context. Preserve the original failure when updating an order to `FAILED` and writing its audit event.
