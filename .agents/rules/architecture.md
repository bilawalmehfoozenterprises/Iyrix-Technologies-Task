# Architecture Rules

These are code organization and dependency rules, not a preselected feature design. Decide feature boundaries from the requirements and existing code before creating files. Do not invent features or pre-create folders that the work does not need.

## Feature-first organization

Keep code that changes together inside a feature slice. Use the existing source root (`src/` when the project has one), and follow this generic shape for each feature:

```text
src/
├── app/                         # Next.js routes and HTTP adapters
├── features/
│   └── <feature-name>/
│       ├── actions/             # feature mutation adapters
│       ├── components/          # feature UI
│       ├── domain/               # pure business rules and types
│       ├── hooks/                # feature client workflows
│       ├── queries/              # feature read use cases
│       ├── schemas/              # input validation
│       └── services/             # feature use-case orchestration
├── dal/                          # server-only persistence boundary
├── server/                       # shared DB, auth/session, and env setup
└── shared/                       # code genuinely used across features
```

Create only the folders a feature needs. Do not treat this example as a requirement to create specific features, files, or classes. Put feature-specific code in its feature slice; put code in `shared/` only when multiple features need it.

## Responsibility boundaries

- `domain/` owns business vocabulary, rules, invariants, state machines, and domain types. Keep it framework- and persistence-independent: no React, Next.js, HTTP, ORM, SQL, environment variables, or network calls. Pass nondeterministic inputs such as time or IDs explicitly.
- `components/` compose and render UI. They do not contain business rules, database access, or multi-step asynchronous workflows.
- `hooks/` contain custom hook implementations and feature client workflows such as effects, browser APIs, forms, and asynchronous interaction state. Never define custom hooks in component files. Components may call imported feature hooks; component-local state is only for trivial, temporary presentation state. If a component accumulates multiple state values, effects, or several non-trivial handlers, extract cohesive responsibilities into feature hooks and components.
- `actions/` contain feature-owned Server Action adapters. Validate input, establish the caller context, call a service, and map its result to a client-safe response. Actions do not own business rules or access the ORM directly.
- `queries/` contain feature-owned, server-only read use cases. They compose DAL reads and return minimal DTOs for routes or screens; they do not mutate data or access the ORM directly.
- `services/` orchestrate feature use cases and side effects by calling domain functions and the DAL. Keep sequencing here and decision rules in `domain/`.
- `schemas/` define validation at untrusted input boundaries. Client-side validation never replaces server-side validation.
- Keep feature types near the code that owns them. Promote a type to `shared/` only when multiple features genuinely use the same contract.

## Data Access Layer

- All ORM and SQL access lives in `src/dal/`. Add `import 'server-only'` to DAL modules.
- Split DAL modules by data boundary. DAL functions own persistence operations, transaction-bound reads/writes, safe DTO mapping, and scoping records to a verified caller context. They do not orchestrate a feature workflow or render UI.
- Feature queries and services call the DAL. Never import the ORM client from `app/`, a component, a hook, or general shared code.
- DAL may depend on shared `server/` database/auth primitives. DAL must not import from `features/` or `app/`.

## Next.js boundaries and dependency direction

- `app/` owns URLs, route parameters, metadata, and HTTP adaptation. A page composes a feature page component and its query result; it does not build a full feature UI or contain business logic.
- A Route Handler validates/translates the request, calls a feature service, and translates the result to HTTP. It does not contain business rules or ORM queries, and it does not use a Server Action as an HTTP adapter.
- Keep data loading in Server Components and feature queries. Use Client Components only for interactions that require them, at the smallest practical boundary. Server Components must not call client hooks.
- Use this dependency direction:

  ```text
  app pages -> feature queries -> DAL -> server/database
  app routes -> feature services -> domain + DAL
  components -> imported feature hooks -> feature actions
  feature actions -> schemas + services
  domain -> no framework, database, or UI layer
  ```

- Avoid circular feature dependencies. Do not let DAL import a feature or let UI import server persistence code.
- Use direct file imports so boundaries remain visible. Avoid top-level barrel files that re-export whole features.
- Check the installed Next.js documentation for version-specific route props, Server Actions, caching, and runtime behavior.

## Plan and review boundaries

Before implementing a feature, inspect nearby code and write a brief file map. Identify which responsibilities the feature needs and where each will live; mark unused layers as unnecessary instead of putting their work in the wrong layer. Plan the Server/Client boundary before writing JSX.

Before handoff, review the changed tree and confirm that responsibilities follow these rules, custom hooks are outside component files, routes and UI have no business or persistence logic, reads and writes flow through the feature and DAL boundaries, and client code receives only the data it needs.
