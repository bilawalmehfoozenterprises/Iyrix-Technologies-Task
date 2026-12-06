# Validation Rules

- Validate all external input at the server boundary with Zod or an equivalent schema library.
- Reuse feature schemas for HTTP forms/actions and service input where they represent the same contract; avoid divergent duplicate rules.
- Validate domain, provider enum, mailbox count (1–50), status filters, pagination, and idempotency key shape explicitly.
- Convert validation and domain failures to the documented error response shape. Never treat client-side validation as sufficient.
