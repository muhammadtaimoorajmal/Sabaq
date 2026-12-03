# Security review

A review of Sabaq against the [OWASP Top 10 (2025)](https://owasp.org/Top10/). Each risk lists the
controls in place, where they live in the code, and the test that proves them. Controls marked
**e2e** are checked from the outside, as an attacker would probe them, in
[`e2e/tests/security.spec.ts`](../../e2e/tests/security.spec.ts); the others are covered by the API's
unit and integration tests.

**Reviewed:** December 2026, on the code at the commit that adds this file.

## Summary

| Risk                                          | Status                                           |
| --------------------------------------------- | ------------------------------------------------ |
| A01 Broken access control                     | Controlled                                       |
| A02 Security misconfiguration                 | Controlled; one gap fixed in this review         |
| A03 Software supply chain failures            | Controlled; one development-tool advisory fixed  |
| A04 Cryptographic failures                    | Controlled                                       |
| A05 Injection                                 | Controlled                                       |
| A06 Insecure design                           | Controlled                                       |
| A07 Authentication failures                   | Controlled; one accepted risk (password length)  |
| A08 Software or data integrity failures       | Controlled                                       |
| A09 Security logging and alerting failures    | Controlled; alerting depends on the host         |
| A10 Mishandling of exceptional conditions     | Controlled                                       |

## A01 · Broken access control

- Every route except sign-in, sign-up, password recovery, health and calendar feeds requires a valid
  access token ([`auth/middleware.ts`](../../apps/api/src/auth/middleware.ts)).
- Each service checks access to the specific record, not just the route: class membership and role
  for class data (`ClassService.access`), ownership for personal tasks, group membership for group
  data. A record the person may not see answers **404**, not 403, so its existence is not revealed.
  **e2e:** a second student cannot read, change or delete another student's task.
- The admin console checks the admin role, and that the account is not suspended, on every request
  rather than trusting the token ([`admin/routes.ts`](../../apps/api/src/admin/routes.ts)). Admins
  cannot change their own account, and the last active admin cannot be removed. **e2e:** a student
  gets 403, a visitor 401.
- Suspending an account ends all its sessions at once.

## A02 · Security misconfiguration

- The API sends Helmet's headers with the strictest content security policy (`default-src 'none';
  frame-ancestors 'none'`, since it never serves HTML), `no-referrer`, `nosniff`, and
  `Cache-Control: no-store` on every response; `X-Powered-By` is removed. **e2e.**
- CORS allows only the configured web origins, with credentials.
- **Fixed in this review:** the web app had no content security policy. The build now adds one
  ([`apps/web/vite.config.ts`](../../apps/web/vite.config.ts)): scripts only from Sabaq itself plus
  the one inline script by its hash, requests only to Sabaq's API, no plugins, no `<base>`
  hijacking, forms only to Sabaq. **e2e:** no page triggers a violation, and injected markup with an
  inline event handler does not run. The host must add `frame-ancestors 'none'` (a `<meta>` policy
  cannot); this is part of the deployment checklist.
- Configuration is validated at start-up with Zod; production refuses to start without
  `MONGODB_URI`, a `JWT_SECRET` of at least 32 characters and mail settings
  ([`config/env.ts`](../../apps/api/src/config/env.ts)).
- Request bodies are limited in size, and every `/api` route is rate-limited.

## A03 · Software supply chain failures

- Dependencies are pinned in `package-lock.json` and installed with `npm ci` in CI.
- `npm audit --omit=dev` (what runs in production): **0 vulnerabilities**.
- `npm audit` (including development tools) reported one critical advisory,
  [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), in `cross-spawn`, used
  only by ESLint on developer machines. Fixed by updating the lockfile; `npm audit` now reports 0.
- Dependabot watches for updates weekly; updates are applied on `main` and pass the full test suite.
- Secret scanning runs on every check (`npm run lint:secrets`) and on GitHub.

## A04 · Cryptographic failures

- Passwords are hashed with Argon2id using the parameters OWASP recommends (19 MiB, 2 iterations)
  ([`lib/password.ts`](../../apps/api/src/lib/password.ts)).
- Access tokens are HS256 JWTs with issuer, audience and expiry; verification pins the algorithm, so
  `alg: none` and unsigned tokens are rejected. **e2e.**
- Refresh tokens, e-mail verification and password reset tokens are 256-bit random values stored
  only as SHA-256 hashes.
- Calendar feed addresses contain a 192-bit random token. It is stored as is, because the settings
  page shows the address again; anyone who has it can only read that person's calendar, and it can
  be replaced or turned off at any time.
- In production, cookies are `Secure`; the host must serve HTTPS only (deployment checklist).

## A05 · Injection

- Every request body, query and route parameter is parsed with a shared Zod schema before use
  (`parseInput`), so a field that should be text cannot carry a MongoDB operator. Mongoose runs with
  `strictQuery`. **e2e:** `{"$ne": null}` as e-mail and password is rejected with 400.
- React escapes all text; the app never sets raw HTML. Links in announcements must be `https://`
  addresses and open with `rel="noopener noreferrer"`.
- The calendar export escapes text per RFC 5545.
- Uploaded avatars are accepted only as PNG, JPEG or WebP, checked by their file signature as well as
  their declared type, and limited in size.

## A06 · Insecure design

- Roles are defined once, in the shared package, and enforced by the API; the web app only hides what
  a person cannot use.
- Error messages never reveal whether an e-mail address has an account: sign-in takes the same time
  for unknown addresses, password recovery always answers the same way, and a suspension is
  revealed only after the correct password.
- Destructive actions (suspending, archiving, deleting) ask for confirmation; admin changes are
  logged with who made them.

## A07 · Authentication failures

- Sign-in, sign-up and recovery routes have a stricter rate limit per address.
- Five wrong passwords lock the account for 15 minutes.
- Refresh tokens rotate on every use; reusing a replaced token ends the session (theft detection).
- The refresh cookie is `HttpOnly`, `SameSite=Strict` and scoped to `/api/auth`, and the refresh and
  sign-out routes reject other origins. **e2e.** Access tokens live only in memory.
- People can see and end their sessions on other devices; changing the password ends every other
  session, and resetting it ends all of them.
- **Accepted risk:** the minimum password length is 8 characters, below the 15 that NIST SP 800-63B-4
  asks for when a password is the only factor. Mitigated by the strength meter on sign-up, the rate
  limits, the lockout and Argon2id. Revisit together with two-factor sign-in.

## A08 · Software or data integrity failures

- CI builds from the lockfile; GitHub Actions run with read-only permissions.
- The service worker caches only files listed in the build's own manifest, and the cache is replaced
  with each build.
- The personal data export covers only the signed-in account's own data.

## A09 · Security logging and alerting failures

- Structured logs (pino) with a request id on every line; passwords, tokens, cookies and
  authorization headers are redacted ([`lib/logger.ts`](../../apps/api/src/lib/logger.ts)).
- Logged: account lockouts, refresh token reuse, every admin change, and every server error with its
  stack.
- Alerting on these log lines is set up at the host, as part of deployment.

## A10 · Mishandling of exceptional conditions

- One error handler turns every failure into a consistent JSON error with a code; unexpected errors
  answer a generic 500 with no stack trace or internal detail
  ([`middleware/errors.ts`](../../apps/api/src/middleware/errors.ts)).
- Password verification never throws on a malformed hash; token verification never throws.
- The web app shows a recoverable message for every error code, in both languages, and keeps working
  offline with cached data.

## How to repeat this review

```bash
npm audit                                # dependency advisories
npm run lint:secrets                     # committed secrets
npx playwright test -c e2e/playwright.config.ts security
```
