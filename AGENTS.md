# Mailbox Order Manager

`PRD.md` is the source of truth for product scope and acceptance criteria. This project uses Next.js App Router, strict TypeScript, and PostgreSQL. Use feature-first organization as guidance, not as a preselected product design. Read `.agents/rules/architecture.md` before implementing; decide the feature boundaries from the requirements and existing code.

## Focused rules

Load the applicable rule file before changing that area:

- Architecture: `.agents/rules/architecture.md`
- Authorization and privacy: `.agents/rules/security.md`
- PostgreSQL, migrations, and transactions: `.agents/rules/database.md`
- Input validation: `.agents/rules/validation.md`
- TypeScript: `.agents/rules/typescript.md`
- Tests: `.agents/rules/testing.md`
- Errors and logging: `.agents/rules/error-handling.md`
- Local Docker database: `.agents/rules/docker.md`
- Production safety: `.agents/rules/production.md`
- Post-merge issue, branch, and worktree cleanup: `.agents/rules/post-merge-cleanup.md`

## ACT workflow

For every ACT workflow stage below, invoke the Next.js wrapper in the middle column. The wrapper delegates to its core skill and adds Next.js guidance. When a plan, work item, or another skill recommends a core command, use the matching wrapper instead.

| Stage | Invoke this skill | Core skill it delegates to |
| --- | --- | --- |
| Interview | `act-interview-nextjs` | `act-interview` |
| Create a Spec | `act-create-spec-nextjs` | `act-create-spec` |
| Refine a Spec | `act-refine-spec-nextjs` | `act-refine-spec` |
| Plan GitHub issues | `act-create-issues-nextjs` | `act-create-issues` |
| Implement a Work Item | `act-implement-nextjs` | `act-implement` |

Keep workflow steps proportionate to the PRD's four-hour cap. The local ACT configuration selects GitHub Issues; ask before creating issues or other external artifacts. Creating issues requires a GitHub remote and authenticated CLI. During `act-implement-nextjs`, load the `layman-code-explanations` skill before editing and use its guidance for new or materially changed functions with non-obvious behavior. Skip comments for obvious code.

## Delivery constraints

- Use the available coding agent. Start `docs/AI_WORKLOG.md` before implementation, then update it at the end of each meaningful phase and after material AI corrections or hand edits. Record the planning approach, 3–5 key prompts, at least two reviewed AI errors and their fixes when they occur, hand changes, time per phase, and total time. At the four-hour stop, record unfinished work. Never invent prompts, corrections, or time; label anything not yet observed as pending.
- Follow the PRD's priority order and stop at the four-hour hard cap.
- Keep commits small and meaningful. Update `docs/ARCHITECTURE.md` and the README as required by the PRD. When handling a merged PR, read `.agents/rules/post-merge-cleanup.md` before closing issues or removing branches or worktrees.
- When implementing multiple issues in parallel in separate worktrees, create one pull request per issue. Keep each PR scoped to its issue; do not combine independent worktree branches into a single PR unless the user explicitly asks for that.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
