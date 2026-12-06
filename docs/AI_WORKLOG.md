# AI Work Log

## Status

This log starts during repository preparation, before application implementation. The PRD remains the scope and acceptance source. The work is prioritized as order creation and state transitions, provisioning providers and worker, admin retry and audit views, customer views, then remaining tests and delivery documentation. Work should stop at the PRD's four-hour cap, with unfinished items listed.

**Implementation status:** Issue #2 implementation completed in Codex at the user's request. The PRD requires Claude Code as the sole AI coding tool; that tool requirement is not met by this Codex implementation and must not be reported as met.
**Implementation started:** 2026-12-06 08:29 UTC.
**Implementation finished:** 2026-12-06 08:42 UTC.
**Implementation time tracked:** 0:13 elapsed; active time and time by subphase are not separately measurable from this session.
**Time spent before this log was created:** Not measured; no reliable duration is available.

## Planning approach

- Treat `PRD.md` as the acceptance checklist and keep project guidance focused on implementation constraints rather than preselecting product feature boundaries.
- Work in small, coherent changes and review generated code against authorization, idempotency, valid state transitions, audit history, and safe worker claiming.
- Implement and record each priority slice within the four-hour limit. Track phase time as work happens instead of estimating it afterward.
- The repository setup and planning in this session used Codex. The PRD specifies Claude Code CLI for implementation; Claude Code has not been used in this preparation phase. Do not present this preparation as Claude Code evidence or claim the PRD's tool requirement was met.

## Key prompts so far

These are concise summaries of prompts used during project preparation, not implementation prompts:

1. Create the root product requirements document for the Mailbox Order Manager from the supplied task brief.
2. Set up the project rules and skills for both Claude and Codex, using the ACT workflow and Next.js wrappers.
3. Keep the architecture guidance strict and feature-first, with a DAL and clear feature folders for actions, queries, components, and hooks; leave actual feature boundaries to the requirements and implementation.
4. Add the layman-friendly code explanation guidance for implementation and reference it from `AGENTS.md`.
5. Add the post-merge cleanup guidance and ensure private/local workflow and skill files are ignored.

Add 3–5 prompts that materially steer implementation here as implementation begins. Keep them concise and do not reconstruct prompt text from memory as an exact quotation.

Implementation prompts (summaries):

1. Implement GitHub issue #2 in a Git worktree.
2. Bootstrap only the App Router, strict TypeScript, local PostgreSQL with Docker Compose, Drizzle connection/configuration, migration support, and `.env.example` required by issue #2.
3. Follow the repository's Next.js ACT wrapper, feature-boundary rules, and local runtime/database acceptance criteria.

## AI review corrections

The PRD specifically asks for examples of Claude Code errors. This implementation was done in Codex at the user's request, so the corrections below are honest Codex review findings and do not satisfy that Claude-specific evidence requirement. Add further corrections as they occur; do not relabel these as Claude output.

| # | AI output or assumption | What was wrong and how it was caught | Correction and reviewer |
| --- | --- | --- | --- |
| 1 | Tried to initialize create-next-app in the existing repository root. | The CLI refused because it would conflict with the repository's instruction files. | Generated the starter in `/private/tmp` and selectively merged app files, preserving project guidance. Reviewed and corrected by Codex. |
| 2 | The generated starter config enabled Cache Components and partial prefetching and included Tailwind tooling, although issue #2 asks only for the app/runtime foundation. | These saved CLI defaults added unrelated configuration and dependencies. | Replaced the generated Next config with a minimal config and removed Tailwind setup from the app CSS and package manifest. Reviewed and corrected by Codex. |
| 3 | The initial database check command ran the server-only module under Node's default package condition. | The `server-only` marker correctly threw outside the React server condition, so the connectivity check could not execute. | Changed `db:check` to run Node with `--conditions=react-server`; the connection check now succeeds against the local PostgreSQL container. Reviewed and corrected by Codex. |
| 4 | The first Drizzle Kit dependency tree included `esbuild` 0.18.x, which npm audit flagged for a development-server request-origin issue. | The advisory was in a development-only transitive dependency, but it still affected the default dependency audit. | Added an npm override to resolve `esbuild` to patched 0.28.2. A full `npm audit` now reports zero vulnerabilities; migration and lint commands still pass. Reviewed and corrected by Codex. |

## Hand changes

- During project setup, manually refined the architecture guidance after an initial draft prescribed concrete product feature boundaries before they had been discussed. The guidance now describes reusable boundaries and requires feature boundaries to follow the PRD and codebase.
- Added `skills-lock.json` to `.gitignore` at the user's request.
- Chose the issue's requested Next.js App Router and Drizzle/PostgreSQL stack, kept feature tables out of the bootstrap migration, and added a local-only Docker Compose database plus connection check.
- Replaced create-next-app's saved Cache Components and Tailwind defaults with a minimal app configuration suited to issue #2.
- Overrode Drizzle Kit's vulnerable nested `esbuild` with 0.28.2 after reviewing the npm audit advisory.

Record substantive implementation edits made by hand here, including what changed and why.

## Time by phase

| Phase | Time | Status / notes |
| --- | --- | --- |
| PRD and repository guidance preparation | Not measured | Completed before this log was created; duration cannot be reconstructed reliably. |
| App, runtime, and local database foundation | Included in combined 0:12 elapsed | Phase split is not separately measurable. |
| Review, acceptance verification, and setup documentation | Included in combined 0:12 elapsed | `npm ci`, lint, TypeScript check, production build, local migration, database connection check, full npm audit, and HTTP app startup completed. No tests were added or run. |
| Worktree commits and final review | Included in combined 0:13 elapsed | Three small commits created; working tree clean at completion. |
| **Total tracked** | **0:13 elapsed** | 2026-12-06 08:29–08:42 UTC. Earlier repository preparation time is unknown and excluded. |

Update this table as work proceeds. Keep measured working time separate from elapsed wall-clock time, and list unfinished work when the four-hour cap is reached.
