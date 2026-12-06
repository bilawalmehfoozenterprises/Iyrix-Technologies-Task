# Security and Authorization Rules

- Treat application code as the authorization boundary. Check the current session and role in every Server Action, Route Handler, worker-triggered customer mutation, and service entry point that can be called with user-controlled identifiers.
- Customer reads and writes must be scoped to the authenticated customer's user ID. Admin-only operations must require the admin role server-side; hiding controls in the UI is not authorization.
- Use a neutral not-found response for records the caller cannot access. Do not leak whether another customer's order exists.
- Keep database credentials, session secrets, and provider details server-only. Do not expose them in `NEXT_PUBLIC_*` values or error responses.
- Validate untrusted inputs before service calls. Log only safe diagnostic details.
- Use isolated local/test databases. Never run local work or tests against production data.
