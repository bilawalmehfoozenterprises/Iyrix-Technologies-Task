# Testing Rules

- Cover the pure order state machine with unit tests, including valid and invalid transitions.
- Cover order creation with an integration test using isolated PostgreSQL and the real migration/repository path. Do not mock the database in this test.
- Make provider tests deterministic with an injected fake; automated tests must not wait for random failures or real multi-second provider calls.
- Add focused authorization, validation, idempotency, and worker-claim negative cases as those boundaries are implemented.
- Follow the configured test runner and package scripts. Do not assume a framework or install versions from another project.
