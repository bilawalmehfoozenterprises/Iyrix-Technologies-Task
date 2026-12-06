# AI Work Log

## Status

This log starts during repository preparation, before application implementation. The PRD remains the scope and acceptance source. The work is prioritized as order creation and state transitions, provisioning providers and worker, admin retry and audit views, customer views, then remaining tests and delivery documentation. Work should stop at the PRD's four-hour cap, with unfinished items listed.

**Implementation status:** Not started.  
**Implementation time tracked:** 0:00.  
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

## AI review corrections

The PRD asks for at least two examples of Claude Code being wrong and how each issue was corrected. Claude Code has not been used so far, so there are no honest Claude Code examples to record yet. Add each example below only when it occurs; include the proposed output, the specific problem found during review, and the correction.

| # | AI output or assumption | What was wrong and how it was caught | Correction and reviewer |
| --- | --- | --- | --- |
| 1 | Pending: record during implementation | Pending | Pending |
| 2 | Pending: record during implementation | Pending | Pending |

## Hand changes

- During project setup, manually refined the architecture guidance after an initial draft prescribed concrete product feature boundaries before they had been discussed. The guidance now describes reusable boundaries and requires feature boundaries to follow the PRD and codebase.
- Added `skills-lock.json` to `.gitignore` at the user's request.

Record substantive implementation edits made by hand here, including what changed and why.

## Time by phase

| Phase | Time | Status / notes |
| --- | --- | --- |
| PRD and repository guidance preparation | Not measured | Completed before this log was created; duration cannot be reconstructed reliably. |
| Application implementation | 0:00 tracked | Not started. Start tracking when implementation begins. |
| Review, tests, and delivery documentation | 0:00 tracked | Not started. |
| **Total tracked** | **0:00** | Pre-log preparation time is unknown and excluded. |

Update this table as work proceeds. Keep measured working time separate from elapsed wall-clock time, and list unfinished work when the four-hour cap is reached.
