# Full Stack Engineer Test Task: Mailbox Order Manager

**Stack:** Next.js (App Router, TypeScript) + PostgreSQL  
**Tool:** Claude Code CLI  
**Time limit:** 3–4 hours of working with Claude Code (hard cap)

## Objective

Build a small internal tool for a company that sells pre-warmed Google and Microsoft mailboxes. The task evaluates how you work with an AI coding agent: how you plan, steer, and review its work; how quickly you move; and which design patterns you choose.

## Product requirements

### Authentication and roles

- Provide login using seeded users.
- Support two roles:
  - **Customer:** can see only their own orders.
  - **Admin:** can see all orders.

### Orders

- A customer can create an order with:
  - A domain.
  - A provider: `google` or `microsoft`.
  - A mailbox count from 1 to 50.
- Order creation must be idempotent.
- Implement the following status flow:

  ```text
  PENDING → PROVISIONING → ACTIVE
                         ↘ FAILED
  ```

- An admin can retry a `FAILED` order, returning it to `PENDING`.
- Reject invalid status transitions.
- Persist every status transition in an audit log.

### Provisioning worker

- Run provisioning in a background worker through a provider abstraction.
- Provide mocked Google and Microsoft providers. Each call should take a few seconds and fail randomly about 20% of the time.
- Running the worker twice must never process the same order twice.

### Screens

- Customer order list.
- Order creation form.
- Order detail showing per-mailbox status and the audit log.
- Admin order list with status and provider filters, pagination, and a retry button.

### Validation and errors

- Validate input, for example with Zod.
- Return consistent error responses.

## Technical requirements

- Next.js App Router and strict TypeScript.
- PostgreSQL with Prisma or Drizzle.
- Include database migrations and seed data.
- Include a `docker-compose.yml` for PostgreSQL and an `.env.example`.
- Use layered code: route handlers and UI components must not contain business logic.
- Include unit tests for the state machine and one integration test for order creation.

## Documentation and AI-use evidence

### `docs/ARCHITECTURE.md`

Name each design pattern used (for example, Strategy, state machine, repository or service layer, queue and worker), explain where it lives and why it was chosen, and describe one alternative that was rejected.

### `CLAUDE.md`

Add a `CLAUDE.md` at the repository root.

### `docs/AI_WORKLOG.md`

Document:

- Your planning approach.
- 3–5 key prompts.
- At least two times Claude Code was wrong and how you fixed the issue.
- What you changed by hand.
- Time spent per phase and the total time.

Use small, meaningful commits; do not make one giant commit.

## Submission requirements

- Share the GitHub repository with the reviewers.
- Include a README that lets someone run the project from a clean clone in under 10 minutes. Cover setup, migrations, seeding, how to start the app and worker, admin and customer logins, how to run tests, and known limitations.
- Link a 2–3 minute demo video at the top of the README. Show a customer creating an order, one success and one failure, an admin viewing the audit log and retrying an order, and the tests running.

## Time cap and scope priority

Stop when you reach four hours and list anything unfinished. Prioritize work in this order:

1. Order creation and the state machine.
2. Provider abstraction and worker.
3. Admin list, retry, and audit log.
4. Customer views.
5. Tests.

## Evaluation

| Area | Weight |
| --- | ---: |
| Approach with Claude Code (planning, steering, critical review) | 25% |
| Design patterns and architecture | 20% |
| Correctness and robustness (idempotency, safe worker) | 20% |
| Code quality and tests | 15% |
| Time management against scope delivered | 10% |
| README, video, and commit history | 10% |

### Red flags

- One giant commit.
- Business logic in route handlers.
- No evidence that AI output was reviewed.
- A README that fails on a clean machine.

## Rules

Claude Code must be the only AI coding tool used for the implementation. The work must be your own, and you must be able to explain every part in a follow-up call.
