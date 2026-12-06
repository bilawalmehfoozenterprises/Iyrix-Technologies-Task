# AI Work Log

## Status

This log starts during repository preparation, before application implementation. The PRD remains the scope and acceptance source. The work is prioritized as order creation and state transitions, provisioning providers and worker, admin retry and audit views, customer views, then remaining tests and delivery documentation. Work should stop at the PRD's four-hour cap, with unfinished items listed.

**Implementation status:** Issue #3 implementation complete in `codex-issue-3-state-machine`; the broader PRD remains in progress.
**Implementation time tracked:** Not reliably measured for this issue slice; no duration is claimed.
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

1. Implement GitHub issue #3 in its own worktree while issue #2 proceeds separately.
2. Keep the order and mailbox transition rules framework-independent and derive work from the issue acceptance criteria and PRD.
3. Cover valid and invalid transitions, rollup, and partial readiness in focused unit tests.

The feature file map is intentionally small: `src/features/orders/domain/order-state.ts` owns the pure rules and summary; a colocated `order-state.test.ts` covers them without requiring Next.js or database setup. The focused Node test run passed all 7 tests with `node --test src/features/orders/domain/order-state.test.ts`.

## AI review corrections

The PRD asks for at least two examples of Claude Code being wrong and how each issue was corrected. Claude Code has not been used so far, so there are no honest Claude Code examples to record yet. Add each example below only when it occurs; include the proposed output, the specific problem found during review, and the correction.

| # | AI output or assumption | What was wrong and how it was caught | Correction and reviewer |
| --- | --- | --- | --- |
| 1 | Pending: record during implementation | Pending | Pending |
| 2 | Pending: record during implementation | Pending | Pending |

Codex is the implementation agent in this session; the PRD's Claude Code-only evidence requirement cannot be represented as satisfied. Record any review corrections that occur, without relabeling them as Claude Code examples.

## Hand changes

- During project setup, manually refined the architecture guidance after an initial draft prescribed concrete product feature boundaries before they had been discussed. The guidance now describes reusable boundaries and requires feature boundaries to follow the PRD and codebase.
- Added `skills-lock.json` to `.gitignore` at the user's request.

Record substantive implementation edits made by hand here, including what changed and why.

- Reviewed the generated issue #3 implementation against each acceptance criterion. The parent order remains `FAILED` when any mailbox fails, while the summary still reports active mailbox count and partial readiness.
- No separate manual source edits or AI behavior corrections were needed during this slice.

## Time by phase

| Phase | Time | Status / notes |
| --- | --- | --- |
| PRD and repository guidance preparation | Not measured | Completed before this log was created; duration cannot be reconstructed reliably. |
| Application implementation | Not reliably measured | Issue #3 domain rules and tests completed. |
| Review, tests, and delivery documentation | Not reliably measured | Focused 7-test run and diff review completed; full PRD delivery is in progress. |
| **Total tracked** | **Not reliably measured** | Pre-log preparation time is unknown and excluded. |

Update this table as work proceeds. Keep measured working time separate from elapsed wall-clock time, and list unfinished work when the four-hour cap is reached.
