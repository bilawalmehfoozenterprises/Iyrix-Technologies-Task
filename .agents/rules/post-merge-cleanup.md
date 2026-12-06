# Post-merge cleanup

- After a PR is merged, verify that the issue it resolves is closed. If the target branch does not auto-close issues, close only issues whose work is fully resolved and reference the merged PR. Do not close issues that are only related or still have unfinished work.
- After merging a PR, update the primary local working tree to the PR's target branch: fetch first, then fast-forward to the latest matching remote branch. Do not reset, rebase, or discard local commits or changes to force synchronization. If the branch has diverged or has uncommitted work, preserve it and report why it could not be safely updated.
- Delete the merged PR's dedicated local worktree only after preserving local-only work. Do not force-remove a dirty worktree or one shared with active work.
- Before deleting the PR's source branch locally or remotely, check for other open PRs using it. If the remote branch was already deleted, prune its stale remote-tracking ref.
- Preserve local-only and ignored files before removing a worktree. Do not inspect or print secrets. If its contents cannot be preserved safely, leave the worktree in place and report why.
- Keep the repository's default, integration, protected, backup, and explicitly retained shared branches out of feature-branch cleanup. Inspect the repository's actual branch conventions; do not assume branch names.
