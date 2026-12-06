# AI Work Log

## Status

`PRD.md` remains the source of truth. The work follows its priority order and four-hour cap. Issues #2 and #3 are complete; the broader product remains in progress.

**Implementation status:** Issues #2 and #3 completed; issue #9 is complete in its worktree, while issue #4 continues in its sibling worktree.
**Implementation tool:** Codex was used at the user's request. The PRD requires Claude Code as the sole AI coding tool, so that requirement is not met.
**Measured elapsed time:** 0:13 for issue #2 (2026-12-06 08:29–08:42 UTC). Issue #3 and earlier repository preparation time were not reliably measured.

## Planning approach

- Treat `PRD.md` as the acceptance checklist and let requirements and existing code determine feature boundaries.
- Work in small, coherent changes and review generated code against the repository rules and the relevant issue criteria.
- Track elapsed time when possible rather than estimating it afterward. Stop at the PRD's four-hour cap and list unfinished work.

## Key prompts so far

These are concise summaries of prompts used during project preparation and implementation, not exact quotations:

1. Create the root product requirements document for the Mailbox Order Manager from the supplied task brief.
2. Set up project rules and skills for both Claude and Codex, using the ACT workflow and Next.js wrappers.
3. Keep the architecture guidance feature-first, with a DAL and clear responsibility boundaries; leave feature boundaries to the requirements and codebase.
4. Implement issue #2's App Router, strict TypeScript, local PostgreSQL, Drizzle configuration, migration, and environment example in a worktree.
5. Implement issue #3's framework-independent order and mailbox state rules, including invalid transitions, retry, rollup, and partial readiness.
6. Implement issue #4's Drizzle persistence schema and migration, and issue #9's server-only mock provider adapters in parallel worktrees.

## AI review corrections

The PRD asks specifically for examples of Claude Code errors. Claude Code was not used; the entries below are Codex corrections and do not satisfy that Claude-specific evidence requirement.

| # | AI output or assumption | What was wrong and how it was caught | Correction and reviewer |
| --- | --- | --- | --- |
| 1 | Tried to initialize create-next-app in the existing repository root. | The CLI refused because it would conflict with the repository's instruction files. | Generated the starter in `/private/tmp` and selectively merged app files, preserving project guidance. Reviewed and corrected by Codex. |
| 2 | The generated starter config enabled Cache Components and partial prefetching and included Tailwind tooling, although issue #2 asks only for the app/runtime foundation. | These saved CLI defaults added unrelated configuration and dependencies. | Replaced the generated Next config with a minimal config and removed Tailwind setup. Reviewed and corrected by Codex. |
| 3 | The initial database check command ran the server-only module under Node's default package condition. | The `server-only` marker correctly threw outside the React server condition, so the connectivity check could not execute. | Changed `db:check` to run Node with `--conditions=react-server`; the check then succeeded against local PostgreSQL. Reviewed and corrected by Codex. |
| 4 | The first Drizzle Kit dependency tree included `esbuild` 0.18.x, which npm audit flagged for a development-server request-origin issue. | The advisory was in a development-only transitive dependency, but it still affected the default dependency audit. | Added an npm override to resolve `esbuild` to patched 0.28.2. A full `npm audit` reports zero vulnerabilities; migration and lint still pass. Reviewed and corrected by Codex. |

No additional AI behavior corrections were recorded during issue #3.

For issue #4, review corrections remain pending observation in its separate worktree.

Issue #9 review corrections observed during this phase:

| # | AI output or assumption | What was wrong and how it was caught | Correction and reviewer |
| --- | --- | --- | --- |
| 5 | The first provider implementation named an unused request parameter `_request`. | ESLint still reported the parameter as unused. | Removed the unnecessary parameter name; TypeScript confirms a zero-argument implementation satisfies the provider interface. Reviewed and corrected by Codex. |
| 6 | The deterministic success test initially injected `random() => 1`. | The test source should follow `Math.random`'s `[0, 1)` range, even though that value happened to produce success. | Changed the injected result to `0.99`, which is a valid deterministic success value. Reviewed and corrected by Codex. |
| 7 | The existing order state test imported `order-state.ts` with a TypeScript extension. | Project typecheck failed with TS5097 because `allowImportingTsExtensions` is not enabled. | Changed the test import to the extensionless project-compatible form; the full project typecheck then passed. Reviewed and corrected by Codex. |

## Hand changes

- Refined the initial architecture guidance so it describes reusable boundaries instead of prescribing product features before they were discussed.
- Added `skills-lock.json` to `.gitignore` at the user's request.
- For issue #2, selected the requested Next.js App Router and Drizzle/PostgreSQL stack, kept feature tables out of the bootstrap migration, added local Docker Compose configuration, and documented clean setup.
- For issue #3, reviewed the state rollup so any failed mailbox keeps the order `FAILED` while ready mailboxes and partial readiness remain visible.
- For issue #9, added a server-only provider contract and mock factory with injectable delay and randomness. Added focused deterministic tests and a package test command; changed the existing state test's import extension after typecheck exposed it.
- Combined the issue #2 and #3 architecture and worklog entries after their PRs overlapped on these documentation files.

## Time by phase

| Phase | Time | Status / notes |
| --- | --- | --- |
| PRD and repository guidance preparation | Not measured | Completed before implementation; duration cannot be reconstructed reliably. |
| Issue #2 app, runtime, and database foundation | Included in 0:13 elapsed | Measured interval 08:29–08:42 UTC on 2026-12-06; subphase split unavailable. |
| Issue #2 review and delivery documentation | Included in 0:13 elapsed | `npm ci`, lint, TypeScript check, production build, local migration, database connection check, full npm audit, and HTTP startup completed. |
| Issue #3 domain rules and review | Not reliably measured | Focused Node test run passed all 7 tests; diff review completed. |
| Issue #9 provider adapters and tests | 0:03 elapsed | Measured from 09:00 to 09:03 UTC on 2026-12-06; worktree implementation and focused review completed. |
| **Total reliably tracked** | **0:16 elapsed** | Includes issue #2 and issue #9. Issue #3, issue #4, and pre-implementation time are excluded because they were not measured here. |

The four-hour cap has not been reached. Continue tracking later work and list any unfinished scope when the cap is reached.
