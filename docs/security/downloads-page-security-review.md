# Security Review — Dashboard Downloads Page (`/dashboard/downloads`) and Download API (`/api/download`)

Date: {{DATE}}
Reviewer: Automated security assessment
Scope: Client page `src/app/dashboard/downloads/page.tsx` and server route `src/app/api/download/route.ts`, plus related utilities under `src/lib/security.ts` and `src/lib/security/captcha.ts`.

## Overall Verdict
- The flow is generally well-protected: authenticated access, input validation, rate limiting, site-level authorization, and credit checks are in place. Credits are only deducted after a successful download, and provider failures are handled without charging users.
- Main gap: CAPTCHA and risk assessment are only enforced client-side; the server download endpoint does not verify CAPTCHA tokens or assess risk. A logged-in user or script can POST directly to `/api/download` and bypass client gating. This is the most important fix to reach “very secure”.

## Strengths
- Authentication
  - Web: `getServerSession(authOptions)` is required; unauthenticated requests return `401`.
  - Extension: Bearer token flow validates active, non‑revoked `extensionToken` in DB and updates `lastUsed`.
- Authorization
  - Per‑site access enforced via `isSiteEnabledForUser(userId, provider)`; unauthorized access returns `403`.
- Input Validation & Sanitization
  - `validate.downloadRequest` (Zod) enforces URL, provider allow‑list, and `imageId` regex; URL is sanitized before use.
  - Client side dedup and parsing of URLs avoids malformed input; unsupported sites are filtered.
- Rate Limiting
  - `checkRateLimit` with `rateLimitConfigs.download` (`prod`: 10/min per user) blocks excessive calls and logs events.
- Credit & Subscription Controls
  - `checkUserCredits` validates user status, active subscription and sufficient credits; credits are deducted only after successful download.
- Logging & Headers
  - `securityLogger` logs invalid input and rate limit violations; API responses include security headers.
  - Provider errors and timeouts are handled gracefully with clear user messaging and no credit deductions.

## Risks & Gaps
- Server‑side CAPTCHA not enforced
  - The client runs `/api/security/assess-risk` and may display a CAPTCHA, but `/api/download` neither assesses risk nor verifies a CAPTCHA token. Direct POSTs can bypass client checks.
- Dev rate limits are lenient
  - In development: 50 requests/30s. Ensure production runs with `NODE_ENV=production` to use stricter limits.
- In‑memory rate limiting
  - `checkRateLimit` uses an in‑memory map; on multi‑instance deployments this won’t coordinate. Use Redis or a shared store.
- CORS configuration
  - `Access-Control-Allow-Origin: *` and `Access-Control-Allow-Credentials: false` exist for extension compatibility. Review production posture to limit origins as appropriate.
- CSRF tokens
  - Endpoint relies on session and CORS behavior; no explicit CSRF token. Consider adding a CSRF token for sensitive POSTs.
- API key exposure safeguards
  - Server code uses external API key safely. Avoid importing `getStockInfo` or other API-keyed functions client‑side to prevent key exposure in bundles.

## Recommended Fixes (Prioritized)
1) Enforce risk assessment and CAPTCHA on the server
- In `/api/download/route.ts`:
  - Call `assessThreatLevel(request, userEmail, '/api/download')` early.
  - If `requiresCaptcha` is true, require a CAPTCHA token (e.g., header `X-Captcha-Token`) and verify via `verifyCaptcha`.
  - Reject when missing/failed. Log via `securityLogger`.

2) Strengthen rate limiting storage
- Replace in‑memory `rateLimitStore` with Redis (or similar) in production to ensure consistency across instances.

3) Review CORS for production
- Keep permissive CORS only for the browser extension pathway. For the web app, restrict `Access-Control-Allow-Origin` to the app origin and avoid exposing `*`.

4) Optional: Add CSRF protection
- Add a CSRF token to authenticated POSTs that change state or deduct credits.

## Quick Checks Performed
- Verified client initiates stock info via local route (`/api/stock/info`) and not via client‑side API key calls.
- Confirmed credits are validated before download and only deducted after success.
- Confirmed per‑site access permissions are enforced server-side.
- Checked security headers present on responses.
- Verified failure modes avoid charging users and provide actionable messages.

## Key References
- Client: `src/app/dashboard/downloads/page.tsx`
- Server: `src/app/api/download/route.ts`
- Validation & Rate Limit: `src/lib/security.ts`
- CAPTCHA & Risk: `src/lib/security/captcha.ts`

## Status
- Current posture: Good baseline security with authentication, validation, rate limiting, and authorization.
- To reach “very secure”: implement server‑side CAPTCHA verification driven by risk assessment; adopt shared rate limit storage; tighten CORS in production.