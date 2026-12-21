# P03 · Close the critical security holes

| | |
|---|---|
| **Day** | Sun 20 Dec (Day 3) |
| **Build** | Claude Code `cc/p03-security` (backend) · Codex `cx/p03-auth-frontend-and-tests` (tests first, then frontend login) |
| **Verify** | each verifies the other's branch |
| **Your time** | ~5 h |
| **Merge order** | Codex's tests are committed first (they fail on `main`); merge Claude Code's branch when they pass; then merge Codex's branch |

## Problems this fixes (from the gstack review)

| Problem | Where |
|---|---|
| Users can write into each other's chats | `chatController.streamChat` accepts any `conversationId` |
| One shared rate limit for every user behind Render's proxy (confirmed by test) | no `trust proxy` in `app.js` |
| Refresh tokens and org API keys stored as plain text; an API key gets its owner's full role | `RefreshToken.token`, `Organization.apiKey` |
| 7-day login tokens; deactivated users keep access | `JWT_EXPIRES_IN=7d`; `isActive` not checked per request |
| Tokens kept in browser localStorage | `frontend/src/hooks/useAuth.jsx` lines 29 and 38 |
| Lawyer emails in public responses | `lawyerController.js` lines 36 and 67 |
| No UUID checks on IDs; `/health` shows environment and memory | routes/*, `routes/health.js` (fixed in P02) |

---

## BUILD PROMPT A · tests first (paste into Codex)

```
Task: write the security tests that P03's fixes must pass. Branch:
cx/p03-auth-frontend-and-tests. Use the test setup from P04 (real Postgres,
network blocked). Commit these tests FIRST; most should fail on main today.

backend/tests/:
- ownership.test.js: users A and B. B gets 404 when appending to A's
  conversation via the chat stream endpoint with A's conversationId, when
  reading A's history, and when listing (A's items never appear). Same for
  documents and analyses.
- auth.refresh.test.js: login sets cookie nyay_rt (httpOnly, SameSite=Strict,
  Path=/api/v1/auth); the JSON body has no refresh token; refresh rotates;
  reusing the old cookie → 401 and the newest token is revoked too; refresh
  without header X-Requested-With: nyayai → 403.
- auth.revocation.test.js: a deactivated user's existing access token → 401;
  bumping tokenVersion → 401.
- ratelimit.test.js: with low limits via env, two users behind the same
  X-Forwarded-For IP have separate API buckets; /auth/login is limited per IP.
- flags.test.js: /api/v1/lawyers, /consultations, /organizations → 404 when
  FEATURE_* are false.
- lawyers.public.test.js (with FEATURE_MARKETPLACE=true): no email or phone in
  any public lawyer response.
- apikey.test.js: "Authorization: Bearer nyay_anything" → 401.
- validation.test.js: non-UUID :id on every parameterised route → 400.
```

## BUILD PROMPT B · backend fixes (paste into Claude Code)

```
Task: fix the critical and high findings. Branch: cc/p03-security. Read
docs/build-kit/02-ARCHITECTURE.md sections 4 and 7. Codex's tests in
backend/tests/ (on cx/p03-auth-frontend-and-tests) define "done": merge that
branch locally and make them pass. Plan first.

1. Proxy and rate limits: app.set('trust proxy', 1) in app.js. Replace the
   single limiter with middleware/rateLimits.js: authLimiter (per IP, 10/min
   on login, register, refresh) and apiLimiter (per user id when signed in,
   else per IP, 120/min). No ERR_ERL_* warnings in logs.
2. Ownership: lib/authz.js#assertOwner(record, userId) throws NotFound (404).
   chatController.streamChat and getHistory load conversations with
   where: {id, userId}; a foreign conversationId → 404 (never create, never
   append). Audit every controller (documents, analysis, consultations,
   organizations, users, chat, legal, admin) for reads or writes by id without
   the user's id; fix them all and list them in the PR.
3. Refresh tokens: migrate RefreshToken to tokenHash = sha256(token +
   REFRESH_TOKEN_PEPPER), familyId, revokedAt, replacedById (02-ARCHITECTURE
   §4). The migration deletes existing rows (everyone logs in again). Every
   refresh issues a new token in the same family and revokes the old one;
   presenting a revoked token revokes the whole family and returns 401.
4. Access tokens: JWT_EXPIRES_IN=15m. The refresh token goes ONLY in a cookie:
   nyay_rt, httpOnly, Secure in production, SameSite=Strict,
   Path=/api/v1/auth, Max-Age 30 days. Login, register and refresh return
   {accessToken, user}, never the refresh token. /auth/refresh requires header
   X-Requested-With: nyayai. /auth/logout revokes the family and clears the
   cookie. CORS: allow-list from FRONTEND_URL (comma-separated),
   credentials: true.
5. Revocation: add User.tokenVersion (default 0) to the JWT. authenticate.js
   loads {id, role, isActive, tokenVersion} on every request (a 30 s in-memory
   cache is fine) and rejects inactive users or a mismatched version. The admin
   "deactivate user" action bumps tokenVersion.
6. API keys: remove the nyay_ API-key branch from middleware/authenticate.js
   and authenticateApiKey; a migration sets organizations.apiKey to NULL.
7. Flags: config/flags.js reads FEATURE_*; mount lawyers, consultations and
   organizations routes (and any public citizen chat) only when their flag is
   true; otherwise they 404.
8. Public lawyer data: drop email and phone from lawyerController's public
   selects (around lines 36 and 67).
9. Validation: param('id').isUUID() on every :id route; length caps (titles
   200, notes 5,000, chat messages 4,000 characters).
10. Errors and headers: errorHandler returns {error:{code,message}} with no
    stack in production; Helmet with CSP default-src 'none',
    frame-ancestors 'none' for the API; x-powered-by off.
11. Logging: utils/logger.js redacts authorization, cookie and set-cookie
    headers, emails and phone numbers; request logs never include tokens.
Unit tests for lib/authz.js and token hashing in backend/src/__tests__/.
Don't change frontend code.
```

## BUILD PROMPT C · frontend login (paste into Codex, same branch, after the tests)

```
Task: move the frontend to in-memory access tokens plus the refresh cookie.
1. frontend/src/hooks/useAuth.jsx: remove every localStorage/sessionStorage
   read or write of tokens. Keep the access token in React state/context. On
   app load call POST /api/v1/auth/refresh with credentials: 'include' and
   header X-Requested-With: nyayai to restore the session.
2. frontend/src/services/api.js: axios withCredentials: true; on a 401,
   refresh once (single-flight: concurrent 401s wait for the same refresh),
   retry the request, and log out if refresh fails.
3. ChatWindow.jsx (streaming fetch): credentials: 'include' and the
   Authorization header from memory; refresh once on 401.
4. Logout calls /api/v1/auth/logout, then clears memory.
5. On start-up, delete any old accessToken/refreshToken keys left in
   localStorage by earlier versions.
Run npm run lint and npm run build.
```

## VERIFY PROMPTS
- **Codex verifies `cc/p03-security`:** use the per-PR security verify prompt in `04-SECURITY-VERIFICATION.md` §4, then add:
  ```
  Also: merge cx/p03-auth-frontend-and-tests locally and run the full backend
  test suite; all of backend/tests must pass. Try three new ways to reach
  another user's data that the tests don't cover, and report what happened.
  ```
- **Claude Code verifies `cx/p03-auth-frontend-and-tests`:**
  ```
  Verify the frontend auth change. You did not write it. Confirm: no token in
  localStorage or sessionStorage anywhere (grep); refresh is single-flight
  (simulate 5 parallel 401s → one refresh call); credentials: 'include' on
  every API call including streaming; logout clears the cookie on the server;
  no dangerouslySetInnerHTML anywhere. Also review the tests: would each one
  fail if its protection were removed? Output findings, APPROVE or BLOCK. Do
  not edit files.
  ```

## Done when
- [ ] Every test in `backend/tests/` passes in CI on `main`.
- [ ] **By hand:**
  - log in, reload the page, and you're still logged in
  - log out, then press Back, and you can't see data
  - deactivate a test user from the admin page and they're logged out within a minute
- [ ] `localStorage` in the browser dev tools shows no tokens.
- [ ] Render logs show no tokens, emails or phone numbers.

## Rollback
Revert both merges. The token migration forces everyone to log in again either way, so tell any users first.
