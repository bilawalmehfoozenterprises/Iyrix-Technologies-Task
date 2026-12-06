# TypeScript Rules

- Keep TypeScript strict. Never use `any` to silence an error; use `unknown` and narrow it.
- Use inferred schema types where practical and keep API/service results explicitly discriminated when callers branch on them.
- Keep shared contracts in the feature that owns them unless multiple features truly share the type.
- Verify framework-specific types against the installed Next.js documentation.
