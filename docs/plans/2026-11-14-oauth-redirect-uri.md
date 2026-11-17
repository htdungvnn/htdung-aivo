# OAuth `redirect_uri_mismatch` Fix and Custom Domain Migration

**Goal:** Repair the Google and Facebook sign-in on the Web client (currently
`Error 400: redirect_uri_mismatch`) and move the production API from the
`workers.dev` hostname to the `aivo.website` custom domain that the OAuth
provider consoles already reference.

**Root cause (verified, not assumed):** the Google OAuth client registered in
the Google Cloud Console holds exactly one redirect URI:

```text
https://api.aivo.website/auth/google/callback
```

It is wrong in two independent ways.

1. **Wrong path.** The API builds the callback from the route spec
   (`docs/features/auth.md`): `/auth/oauth/{provider}/callback`, not
   `/auth/google/callback`.
2. **Wrong host.** `api.aivo.website` had no DNS record at all. The `aivo.website`
   zone contained only MX/TXT records for Cloudflare Email Sending and no
   Worker route and no custom domain.

Evidence: Google's own error payload decodes to
`redirect_uri = https://api.htdung-aivo.workers.dev/auth/oauth/google/callback`,
and a direct probe of the authorization endpoint shows that this exact URI is
rejected (`MISMATCH`) while the registered `https://api.aivo.website/auth/google/callback`
is accepted (`ACCEPTED`).

Facebook was already correct: `https://api.htdung-aivo.workers.dev/auth/oauth/facebook/callback`
is accepted by Meta.

**No application code was at fault.** `buildRedirectUri` in
`apps/api/src/features/auth/oauth/oauth.service.ts` and the authorize request and
the token exchange in `apps/api/src/features/auth/oauth/google.provider.ts` all
use one identical URI on both legs.

---

## Why the custom domain, and not only a console edit

Adding `https://api.htdung-aivo.workers.dev/auth/oauth/google/callback` to the
Google console would unblock the sign-in on its own, but it leaves the
production API on shared `workers.dev` infrastructure. `docs/infra/oauth-setup.md`
already names `api.aivo.website` as the intended production host. Since the
console value was written for that host, completing the domain makes the
console and the deployment agree instead of leaving two parallel truths.

A second, functional reason: the session cookie is `SameSite=Lax` and is set
by the API host. The API and the web app stay on the same registrable domain
(`aivo.website`), so the cookie is sent with the cross-origin requests of the
web app and with the redirect that follows a sign-in. This is a property of
the pair of hosts, not of the `workers.dev` name.

And a third: Google cannot verify a `workers.dev` domain. The domain of a
consent screen has to be verified through the Google Search Console before a
published app can use it, so an app that stays on `workers.dev` cannot leave
the **Testing** status. A domain on the `aivo.website` zone can be verified,
and it can also be moved to another Cloudflare account, because
`workers.dev` belongs to the Cloudflare account that created it.

---

## Constraints

- The deployed Worker must not be redeployed from the dirty working tree. The
  working tree holds uncommitted feature work (coach, analysis, mobile screens).
  A redeploy would publish unreviewed code to production.
- The provider consoles must accept the new URI **before** the API starts
  sending it. Otherwise the sign-in breaks during the cutover.
- `AUTH_API_BASE_URL` is a **secret** on the Worker, not a `var`. Changing it
  needs a secret write, not a settings patch.
- Both provider clients must keep working. The `workers.dev` callback URI stays
  registered during the transition so a rollback is possible.

---

## Plan

### Phase 1 — Infrastructure (no behaviour change)

1. Attach `api.aivo.website` to the `api` Worker and `web.aivo.website` to the
   `web` Worker as Cloudflare custom domains, with automatic TLS.
2. Verify both hosts resolve and answer, and that the API answers `/health`.

This phase changes no routing of the existing clients: they still use
`workers.dev`.

### Phase 2 — Repository configuration

3. `apps/api/wrangler.jsonc`: add `https://web.aivo.website` to
   `AUTH_WEB_ALLOWED_REDIRECTS`, keeping the `workers.dev` and localhost entries.
4. `apps/web/.env.example`, `apps/mobile/.env.example`, `apps/mobile/eas.json`,
   `apps/web/README.md`, `apps/mobile/README.md`: point the clients at
   `https://api.aivo.website`.
5. `apps/web/src/features/auth/api.ts`: **fix the post-authentication
   destination.** `buildOAuthStartUrl` never sends a `redirect`, so the API
   falls back to `webAllowedRedirects[0]`, which is `http://localhost:5173`.
   A sign-in from the production web app therefore lands on localhost. The
   client must send its own origin.

### Phase 3 — Provider consoles

6. Google Cloud Console: add
   `https://api.aivo.website/auth/oauth/google/callback` to the authorized
   redirect URIs, keep the `workers.dev` one. **Done.** Both URIs are
   accepted (verified with the probe).
7. Meta dashboard: add
   `https://api.aivo.website/auth/oauth/facebook/callback` to the valid OAuth
   redirect URIs, keep the `workers.dev` one. **Outstanding** — the Meta
   dashboard has no public Graph API for this field, so it has to be done in
   the dashboard UI.

   The Graph API probe of the new URI currently answers
   `Không thể tải URL`, which means the URI is not registered yet. Until it
   is, Facebook sign-in fails while Google sign-in works. The rollback is one
   secret write, see [Rollback](#rollback).

### Phase 4 — Cutover

8. Write the `AUTH_API_BASE_URL` secret on the `api` Worker with the value
   `https://api.aivo.website`. **Done.**
9. Deploy the web app with `NEXT_PUBLIC_AIVO_API_URL=https://api.aivo.website`.
   **Done.**
10. Verify: the authorize request carries the new redirect URI, the callback
    creates a session, the cookie is set with `Secure`, and the browser lands
    on the web app rather than on localhost. **Done**, except the final
    sign-in, which needs a human to complete the Google consent screen.

### Phase 5 — Documentation

11. `docs/infra/oauth-setup.md`: replace the stale "the registered values are out of
    date" note with the verified production values, document the probe, and
    document the custom domain as the production host. **Done.**
12. `docs/infra/environment.md`, `docs/infra/CICD.md`, `README.md`, `AGENTS.md`: update the
    production base URL. **Done** for the documents that carry the value.

---

## Verification

| Check | Command |
| --- | --- |
| API answers on the custom domain | `curl -s https://api.aivo.website/health` |
| Web answers on the custom domain | `curl -s -o /dev/null -w '%{http_code}' https://web.aivo.website/login` |
| Google accepts the new URI | the probe in `docs/infra/oauth-setup.md` |
| Meta accepts the new URI | the token probe in `docs/infra/oauth-setup.md` |
| The API sends the new URI | `curl -s -o /dev/null -w '%{redirect_url}' 'https://api.aivo.website/auth/oauth/google?client=web'` |
| The callback sets a secure cookie | a browser check of `Set-Cookie` |
| Repository checks | `pnpm lint`, `pnpm check-types`, `pnpm test` |

---

## Rollback

- The `workers.dev` redirect URI stays registered in both provider consoles
  during the transition, so a rollback is a single secret write:
  `AUTH_API_BASE_URL=https://api.htdung-aivo.workers.dev`.
- The custom domains can be detached without touching the Workers.
