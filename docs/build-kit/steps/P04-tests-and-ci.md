# P04 · A test setup you can trust

| | |
|---|---|
| **Day** | Sat 19 Dec (Day 2) for the setup; tests keep growing in every later step |
| **Build** | Codex `cx/p04-test-infra` |
| **Verify** | Claude Code |
| **Your time** | ~1 h |

**Why:** today there are 11 tests (login and health only, database faked) and no CI. Every later step relies on tests that use a real database and fail when a protection is removed.

## Test folders
- `backend/src/__tests__/` holds **unit tests**, written by whichever agent builds the code.
- `backend/tests/` holds **integration and security tests** against a real Postgres, owned by Codex.
- `e2e/` holds **Playwright browser tests**, owned by Codex.

---

## BUILD PROMPT (paste into Codex)

```
Task: a real test setup. Branch: cx/p04-test-infra. Plan first.

1. backend/jest.config.js with two projects: unit = src/__tests__,
   integration = tests/. Integration globalSetup runs
   `prisma migrate reset --force --skip-seed` ONLY if DATABASE_URL's database
   name ends in "_test"; otherwise it throws and refuses to run. A helper
   truncates all tables between test files (TRUNCATE ... RESTART IDENTITY
   CASCADE).
2. backend/tests/helpers/: makeUser({role, isActive}), login(user) →
   {accessToken, cookie}, an authed supertest agent, and factories for
   conversation, document and analysis (more factories come with later steps).
   Import the Express app from src/app.js without starting a server.
3. External services blocked by default: nock.disableNetConnect() with
   localhost allowed. Provide fixture mocks for the AI provider and Pinecone
   (stub utils/claude.js now; switch to services/ai when P05 lands). Any real
   network call fails the test.
4. npm scripts in backend: "test" (both projects), "test:unit", "test:int".
5. Frontend: Vitest + @testing-library/react + jsdom; npm script "test". Two
   starter tests: navigation hides flagged-off links; useAuth never writes to
   localStorage.
6. e2e/: Playwright config (desktop Chromium + Pixel 7 mobile profile) and
   one smoke test that opens Home and Pricing and fails if any forbidden claim
   from P01 appears (keep the list in e2e/forbidden-claims.json).
7. CI (.github/workflows/ci.yml): backend job runs `npm test -- --coverage`
   and prints the coverage summary; frontend job runs `npm test`; a new e2e
   job runs Playwright against the URL in repo variable E2E_BASE_URL, on
   manual dispatch and nightly.
8. backend/tests/README.md: run locally with `docker compose up -d` and
   DATABASE_URL=...nyayai_test.

Touch only backend/tests/**, backend/jest.config.js, backend/package.json
scripts and devDependencies, frontend test setup files and devDependencies,
e2e/**, .github/workflows/ci.yml.
```

## VERIFY PROMPT (paste into Claude Code, on branch `cx/p04-test-infra`)

```
Verify branch cx/p04-test-infra. You did not write it.
1. Safety: point DATABASE_URL at a database whose name does NOT end in _test
   and run the integration tests. They must refuse to run before touching it.
2. Tests use a real Postgres (not mocks) for integration; tables are truncated
   between files; tests pass twice in a row (no leftover state).
3. Network: add a deliberate fetch to https://example.com inside a test; it
   must fail.
4. CI: backend coverage printed; frontend tests run; e2e job only runs on
   dispatch or schedule and reads the base URL from a variable.
5. Each starter test fails if the behaviour it checks is broken (mutate the
   code briefly to check, then revert).
Output: findings table, then APPROVE or BLOCK. Do not edit files.
```

## Coverage targets (checked weekly)
- **Auth, ownership, billing, webhooks, AI caps:** 90% of lines or more.
- **Everything else:** 60% or more.

## Done when
- [ ] CI runs unit and integration tests against Postgres 16 on every PR.
- [ ] Pointed at a non-test database, the integration tests refuse to run.
- [ ] A Playwright smoke test runs against a URL you choose.
