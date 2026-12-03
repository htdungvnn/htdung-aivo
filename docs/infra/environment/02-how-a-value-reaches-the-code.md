# Environment Setup Guide — How a value reaches the code

> [Environment Setup Guide](README.md) · Part 2 of 2 · [← Previous](01-the-two-kinds-of-environment.md)

## How a value reaches the code

The mobile app and the web app read their configuration in exactly one place
each. There is no second source, and no component reads `process.env`
directly.

```ts
// apps/mobile/src/features/auth/constants.ts
export const API_BASE_URL = normalizeBaseUrl(
  process.env["EXPO_PUBLIC_AIVO_API_URL"] ?? "http://localhost:8787",
);

export const MOBILE_REDIRECT_URI =
  process.env["EXPO_PUBLIC_AIVO_REDIRECT_URI"] ?? "aivo://auth/callback";
```

```ts
// apps/web/src/lib/api.ts
export const API_BASE_URL = normalizeBaseUrl(
  process.env["NEXT_PUBLIC_AIVO_API_URL"] ?? "http://localhost:8787",
);
```

Two properties are worth keeping:

- **The default is the local address.** A checkout without any environment
  file still starts, and it points at a local API. The environment file moves
  it to the deployed service.
- **The trailing slash is removed.** `https://host/` plus `/auth/session`
  would become `https://host//auth/session`, which the Worker answers with a 404. A base URL is written by a human, so the normalisation is not
  optional.

The API reads its configuration from the Worker bindings:

```ts
// apps/api/src/features/auth/auth.config.ts
export function resolveAuthConfig(env: Record<string, unknown>): AuthConfig {
  const vars = env as Record<string, string | undefined>;
  return {
    sessionSecret: vars["AUTH_SESSION_SECRET"] ?? "",
    apiBaseUrl: (vars["AUTH_API_BASE_URL"] ?? "http://localhost:8787").replace(
      /\/+$/,
      "",
    ),
    // ...
  };
}
```

The routes are built per request, so the configuration always comes from the
environment that is actually serving the request.

---

## The complete variable reference

### Client variables (public)

| Variable                        | App       | Default                 | Purpose                                                            |
| ------------------------------- | --------- | ----------------------- | ------------------------------------------------------------------ |
| `EXPO_PUBLIC_AIVO_API_URL`      | mobile    | `http://localhost:8787` | The base URL of the AIVO API.                                      |
| `EXPO_PUBLIC_AIVO_REDIRECT_URI` | mobile    | `aivo://auth/callback`  | The deep link of the OAuth callback. Must be in the API allowlist. |
| `EXPO_PUBLIC_APP_VARIANT`       | mobile    | —                       | The build variant: `development`, `preview` or `production`.       |
| `NEXT_PUBLIC_AIVO_API_URL`      | web       | `http://localhost:8787` | The base URL of the AIVO API.                                      |
| `AIVO_API_URL`                  | workspace | —                       | The base URL of the AIVO API, for the Turbo tasks.                 |
| `AIVO_WEB_URL`                  | workspace | —                       | The base URL of the web app, for the Turbo tasks.                  |

### Server variables (secret, on the Worker)

| Variable                                        | Purpose                                                                        |
| ----------------------------------------------- | ------------------------------------------------------------------------------ |
| `AUTH_SESSION_SECRET`                           | HMAC secret for the OTP, session token, OAuth state and exchange code hashing. |
| `AUTH_API_BASE_URL`                             | The public base URL, used to build the OAuth callback URLs.                    |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`     | Enable Google OAuth.                                                           |
| `FACEBOOK_CLIENT_ID` / `FACEBOOK_CLIENT_SECRET` | Enable Facebook OAuth.                                                         |
| `EMAIL_FROM`                                    | The sender address of the OTP emails.                                          |
| `SEPAY_SECRET_KEY`                              | Signs the checkout form of SePay. Optional: without it the checkout is off.    |
| `SEPAY_IPN_SECRET_KEY`                          | Authenticates the payment notifications of SePay.                              |
| `DOCS_PASSWORD`                                 | The password of `/docs` and `/openapi.json`, at least 12 characters. Without it both answer 404. |

### Server variables (plain, in `wrangler.jsonc`)

| Variable                                | Default                                                                                                    | Purpose                                                 |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `AUTH_SESSION_TTL_MINUTES`              | `10080`                                                                                                    | The lifetime of a session.                              |
| `AUTH_OTP_TTL_MINUTES`                  | `5`                                                                                                        | The lifetime of an OTP.                                 |
| `AUTH_OTP_MAX_ATTEMPTS`                 | `5`                                                                                                        | The number of verification attempts per code.           |
| `AUTH_OTP_RESEND_COOLDOWN_SECONDS`      | `60`                                                                                                       | The cooldown between two codes for one address.         |
| `AUTH_OAUTH_STATE_TTL_SECONDS`          | `600`                                                                                                      | The lifetime of an OAuth `state`.                       |
| `AUTH_EXCHANGE_CODE_TTL_SECONDS`        | `120`                                                                                                      | The lifetime of an exchange code.                       |
| `AUTH_SESSION_COOKIE_NAME`              | `aivo_session`                                                                                             | The name of the session cookie.                         |
| `AUTH_WEB_ALLOWED_REDIRECTS`            | `https://web.aivo.website,https://web.htdung-aivo.workers.dev,http://localhost:5173,http://localhost:3000` | The web redirect allowlist.                             |
| `AUTH_WEB_ALLOWED_ORIGINS`              | —                                                                                                          | The CORS allowlist. Falls back to the redirects when absent. |
| `AUTH_MOBILE_ALLOWED_REDIRECTS`         | `aivo://auth/callback`                                                                                     | The mobile deep-link allowlist.                         |
| `AUTH_FACEBOOK_SCOPES`                  | `public_profile`                                                                                           | The scopes of the Facebook consent screen.              |
| `NUTRITION_VISION_CONFIDENCE_THRESHOLD` | `0.75`                                                                                                     | The confidence below which the user reviews the result. |
| `NUTRITION_MAX_IMAGE_BYTES`             | `5242880`                                                                                                  | The largest accepted photo.                             |
| `COACH_CONFIDENCE_THRESHOLD`            | `0.6`                                                                                                       | The confidence below which the coach asks for a review.  |
| `ANALYSIS_DEFAULT_TIMEZONE`             | `Asia/Ho_Chi_Minh`                                                                                          | The timezone of the analysis when the client sends none. |
| `ANALYSIS_OVERVIEW_INSIGHT_LIMIT`       | `5`                                                                                                         | The number of insights the overview returns.             |
| `ANALYSIS_COMPLETENESS_TARGET`          | `0.7`                                                                                                       | The share of a period a day must cover to count as complete. |
| `DASHBOARD_DEFAULT_TIMEZONE`            | `Asia/Ho_Chi_Minh`                                                                                          | The timezone of the dashboard when the client sends none. |
| `DASHBOARD_INSIGHT_LIMIT`               | `3`                                                                                                         | The number of insights the dashboard shows.              |
| `MISSIONS_DEFAULT_TIMEZONE`             | `Asia/Ho_Chi_Minh`                                                                                          | The timezone of the missions when the client sends none. |
| `MISSIONS_SETTLEMENT_LOOKBACK_DAYS`     | `60`                                                                                                        | The number of days the settlement looks back.            |
| `MISSIONS_CALENDAR_MONTHS_BACK`         | `12`                                                                                                        | The number of months the streak calendar shows.         |
| `SCHEDULE_DEFAULT_TIMEZONE`             | `Asia/Ho_Chi_Minh`                                                                                          | The timezone of the schedule when the client sends none. |
| `SCHEDULE_HORIZON_DAYS`                 | `7`                                                                                                         | The number of days the schedule looks ahead.             |
| `SCHEDULE_BUFFER_MINUTES`               | `5`                                                                                                         | The gap between two activities of the day.               |
| `SCHEDULE_SETTLEMENT_LOOKBACK_DAYS`     | `14`                                                                                                        | The number of days the settlement looks back.            |
| `SCHEDULE_EXPLANATION_LOCALE`           | `vi`                                                                                                        | The language of the explanation, `vi` or `en`.          |
| `WEEKLY_REPORT_DEFAULT_TIMEZONE`        | `Asia/Ho_Chi_Minh`                                                                                          | The timezone of the report when the client sends none.  |
| `WEEKLY_REPORT_HISTORY_LIMIT`           | `52`                                                                                                        | The number of reports the history returns.               |
| `BILLING_TRIAL_DAYS`                    | `7`                                                                                                         | The number of days of the trial of AIVO Pro.             |
| `BILLING_DEFAULT_TIMEZONE`              | `Asia/Ho_Chi_Minh`                                                                                          | The timezone of the billing when the client sends none.  |
| `BILLING_EVENT_HISTORY_LIMIT`           | `50`                                                                                                        | The number of subscription events the history returns.   |
| `SEPAY_MERCHANT_ID`                     | —                                                                                                           | The merchant id of SePay. Empty keeps the checkout off.  |
| `SEPAY_ENV`                             | `sandbox`                                                                                                   | `sandbox` or `production`.                               |
| `BILLING_RETURN_URL`                    | `<first web origin>/profile/subscription`                                                                   | The page SePay sends the customer back to.               |
| `DEPLOY_VERSION`                        | `local`                                                                                                     | The commit the Worker runs. Injected at deploy time.     |
| `DEPLOY_ENVIRONMENT`                    | `production`                                                                                                | `production` or `preview`.                               |
| `AI_GATEWAY_ID`                         | —                                                                                                           | The AI Gateway that logs, caches and rate limits the requests. Optional. |
| `AI_MAX_ATTEMPTS`                       | `3`                                                                                                         | The largest number of model calls of one request.        |
| `AI_TIMEOUT_MS`                         | `8000`                                                                                                      | The longest wait of one model call, 1000 to 30000.       |
| `AI_DEADLINE_MS`                        | `20000`                                                                                                     | The longest duration of a whole request, 1000 to 60000.  |
| `AI_MODEL_<TIER>_<POSITION>`            | the model of the configuration                                                                             | Overrides the model of that position of that tier. The position starts at one. |
| `AI_DAILY_BUDGET_USD`                    | `0.11`                                                                                                     | The automatic daily limit of the spending. `0` removes the limit. A missing or invalid value falls back to `0.11`. |
| `AI_ADMIN_TOKEN`                         | —                                                                                                           | The secret of the internal switch of the AI. Optional: without it the internal endpoints stay off. |

Every one of these variables has a fallback in the code, so a missing value
never breaks the Worker. The timezone fallbacks are the timezone of Vietnam,
never the timezone of the server.

---

## The AI routing

The models of AIVO are not named by the features. The features ask the router
for a logical tier, and the router resolves the cheapest model of that tier
from the model registry.

### Where the models live

The identifiers and the prices live in one file:

```text
apps/api/src/features/ai/ai-models.config.ts
```

Replacing a model is a change of that file and of the bindings of the Worker,
and never a change of a feature.

### The bindings of the routing

| Binding               | Effect                                                            |
| --------------------- | ----------------------------------------------------------------- |
| `AI_GATEWAY_ID`       | Routes every inference through an AI Gateway. Optional.            |
| `AI_MAX_ATTEMPTS`     | Caps the number of model calls of one request. Defaults to `3`.    |
| `AI_MODEL_<TIER>_<N>` | Overrides the model of the position `N` of the tier. Manual override. |
| `AI_DAILY_BUDGET_USD` | The automatic daily limit of the spending. Defaults to `0.11`.     |
| `AI_ADMIN_TOKEN`      | The secret of the internal switch of the AI. Optional.             |

The override is the manual escape hatch of the pricing refresh: a model that
becomes expensive or unavailable is replaced by a binding, without a change of
the source code.

### The gate of the AI

The gate decides whether a model may be called at all. It closes for two
reasons:

- `MANUAL`: an operator turned the AI off through the internal endpoint;
- `DAILY_BUDGET`: the cost recorded in `ai_usage` since the start of the
  current UTC day reached `AI_DAILY_BUDGET_USD`.

The default limit of `0.11` US dollar a day is the free allowance of Workers
AI: 10,000 neurons a day at 0.011 US dollar per 1,000 neurons. The recorded
costs are estimates, so the limit is a guard, not an invoice. `0` removes the
automatic limit; a missing or invalid value falls back to `0.11`, so a typo
never removes the guard.

A closed gate never breaks a feature: the router answers `AI_DISABLED` and
every feature keeps its deterministic fallback. A gate that cannot read its
state lets the models run, so an outage of D1 never takes the AI down.

The switch lives in D1, so a deployment never resets it. An operator changes it
through the internal endpoints, which are protected by the `AI_ADMIN_TOKEN`
secret and carry no CORS header:

```bash
pnpm exec wrangler secret put AI_ADMIN_TOKEN
```

```text
GET  /internal/ai/status
POST /internal/ai/disable   { "reason": "FREE_QUOTA_EXCEEDED" }
POST /internal/ai/enable
```

A missing or wrong token gets the same `404` as an unknown path, so the
endpoints never reveal that they exist. Without the secret they stay off.

### The gateway

`AI_GATEWAY_ID` accepts `default`, which lets Cloudflare create the gateway of
the account on the first request, or the name of an existing gateway. The
gateway adds the logging, the caching and the rate limiting of the requests.

```bash
pnpm exec wrangler secret put AI_GATEWAY_ID
```

A deployment without a gateway still works: the router calls Workers AI
directly.

### The usage of the models

Every inference is recorded in the `ai_usage` table of D1, with the feature,
the task, the tier, the model, the tokens, the cost, the latency and whether
a fallback was used. The table never holds a prompt and never holds an
answer.

---

## The subscription

The subscription needs no secret and no external account: the catalogue of
the plans lives in the code of the API, and the entitlement of a user is
resolved from that catalogue on every guarded request.

### The bindings of the billing

| Binding                       | Default            | Effect                                        |
| ----------------------------- | ------------------ | --------------------------------------------- |
| `BILLING_TRIAL_DAYS`          | `7`                | The number of days of the trial of AIVO Pro.   |
| `BILLING_DEFAULT_TIMEZONE`    | `Asia/Ho_Chi_Minh` | The timezone of the billing windows.           |
| `BILLING_EVENT_HISTORY_LIMIT` | `50`               | The number of subscription events returned.    |

Every one of them has a fallback in the code, so a missing value never breaks
the Worker.

### The payment provider: SePay

The payment gateway is **SePay** (https://sepay.vn): a prepaid period of one
month or twelve months, paid on the web by VietQR transfer, NAPAS or card.
While `SEPAY_MERCHANT_ID` or `SEPAY_SECRET_KEY` is empty the checkout answers
`BILLING_PROVIDER_UNAVAILABLE` (501), so nothing is ever half configured.

| Binding                | Kind   | Where it comes from                                                         |
| ---------------------- | ------ | --------------------------------------------------------------------------- |
| `SEPAY_MERCHANT_ID`    | var    | my.sepay.vn → Cổng thanh toán → Cấu hình → Thông tin đơn vị → Merchant ID   |
| `SEPAY_SECRET_KEY`     | secret | Same page → Secret Key (`spsk_test_…` / `spsk_live_…`). Shown only once.     |
| `SEPAY_IPN_SECRET_KEY` | secret | Cấu hình → IPN, auth type `SECRET_KEY`: a value you choose.                  |
| `SEPAY_ENV`            | var    | `sandbox` (default) or `production`, matching the keys.                     |
| `BILLING_RETURN_URL`   | var    | The page SePay sends the customer back to. Default: `/profile/subscription` of the first web origin. |

The setup, once per environment:

```bash
cd apps/api
# 1. The merchant id and the environment go in wrangler.jsonc (vars).
# 2. The two keys are secrets:
pnpm exec wrangler secret put SEPAY_SECRET_KEY
pnpm exec wrangler secret put SEPAY_IPN_SECRET_KEY
# 3. The schema of the orders and of the trial claims:
pnpm db:migrate
```

Then, in the dashboard of SePay, set the IPN URL to
`https://<api>/billing/webhooks/sepay` with the auth type `SECRET_KEY` and
the value of `SEPAY_IPN_SECRET_KEY`. Test in the sandbox first, then switch
`SEPAY_ENV` to `production` together with the LIVE merchant id and keys.

The IPN must be reachable from the internet: a local Worker needs a tunnel
(`cloudflared tunnel --url http://localhost:8787`).

The stores require their own in-app purchase for a digital subscription
sold inside an iOS or an Android app, so the checkout refuses the mobile
channels. A plan bought on the web is attached to the account and works in
the mobile app too.

### The trial

The trial of AIVO Pro starts on the **completion of the onboarding** and
needs no card. It is granted once per account, per OAuth identity, per email
and per phone number: the `trial_claim` table stores a HMAC of each value
(keyed by `AUTH_SESSION_SECRET`), never the value itself. Nothing has to be
configured for it.

---

## Verifying the setup

### The API answers

```bash
curl -s https://api.aivo.website/health
```

```json
{ "status": "ok", "version": "…", "environment": "production" }
```

A `404` means the Worker does not serve `/health`. A `500` means the Worker
is broken. Both mean the URL in the client variable is wrong.

### The OTP request is accepted

```bash
curl -s -X POST https://api.aivo.website/auth/email/otp/request \
  -H 'content-type: application/json' \
  -d '{"email":"you@example.com"}'
```

```json
{ "success": true }
```

The response is always the same, so it never reveals whether the account
exists. A `500` means a secret is missing on the Worker. A `429` means the
rate limit or the resend cooldown is active, which is normal after a few
requests.

### The OAuth start URL is accepted

```bash
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' \
  'https://api.aivo.website/auth/oauth/google?client=mobile&redirect=aivo://auth/callback'
```

A `302` to `accounts.google.com` means the provider is configured. A `400`
means `GOOGLE_CLIENT_ID` or `GOOGLE_CLIENT_SECRET` is missing on the Worker.

### The client points at the right API

```bash
# The mobile app reads the file itself.
cat apps/mobile/.env.local

# The web app.
cat apps/web/.env.local
```

### The repository stays clean

```bash
git status --short
```

No local environment file may appear in the output. If one does, it is not
git-ignored, and the CI check `Verify that local secret files are not
tracked` fails.

---

## Troubleshooting

### The mobile app calls `http://localhost:8787`

The variable was not read.

1. The file is `apps/mobile/.env.local`. A file in the workspace root is not
   read by the Expo CLI, which has its own directory.
2. The dev server has to be restarted. The variable is inlined when the
   bundler starts.
3. The shell environment wins over the file. Check `echo
$EXPO_PUBLIC_AIVO_API_URL`; an exported value overrides the file.

The Expo CLI prints the variables it loaded when it starts:

```text
env: load .env.local
env: export EXPO_PUBLIC_AIVO_API_URL EXPO_PUBLIC_AIVO_REDIRECT_URI EXPO_PUBLIC_APP_VARIANT
```

A variable that is missing from that list is missing from the bundle.

### The local Worker ignores `.env.local`

`wrangler dev` reads `apps/api/.dev.vars` and nothing else. A secret in
`apps/api/.env.local` is invisible to it.

### The OTP request fails with `AUTH_INTERNAL_ERROR`

A secret is missing on the Worker, or the email delivery fails.

```bash
cd apps/api
pnpm exec wrangler secret list   # the names of the secrets
pnpm exec wrangler tail          # the log of the failing request
```

The expected set is `AUTH_SESSION_SECRET`, `AUTH_API_BASE_URL` and
`EMAIL_FROM`, plus the two values of every provider that should work.

### The OAuth login returns to a broken screen

The deep link is not in the allowlist of the API.

```bash
# The allowlist of the deployment.
cd apps/api && pnpm exec wrangler deployments list
```

`AUTH_MOBILE_ALLOWED_REDIRECTS` has to contain exactly the value of
`EXPO_PUBLIC_AIVO_REDIRECT_URI`. A mismatch is not rejected loudly, the user
just ends up on a screen that says the link is no longer valid.

### The OAuth button says "Unsupported sign-in provider"

The provider credentials are missing on the Worker. Both values of a
provider are needed; one alone does not register it.

### The web app gets a CORS error

The origin of the web app is not in `AUTH_WEB_ALLOWED_REDIRECTS`. The
variable is both the CORS allowlist and the redirect allowlist.

### A secret was committed

```bash
# Remove it from the working tree.
git rm --cached apps/api/.dev.vars

# Rotate it. The old value has to be considered compromised.
cd apps/api && pnpm exec wrangler secret put AUTH_SESSION_SECRET
```

Rotating the secret invalidates every session, every pending OTP and every
pending OAuth state. That is the intended behaviour after a leak.

### The turbo cache serves a stale result

```bash
rm -rf node_modules/.cache/turbo .turbo
pnpm turbo run lint --force
```

The environment files are part of the turbo inputs, so a change to one
invalidates the cache. A value that is only exported in the shell is not
part of the inputs, so an export is never cached.

---

[Environment Setup Guide](README.md) · Part 2 of 2 · [← Previous](01-the-two-kinds-of-environment.md)
