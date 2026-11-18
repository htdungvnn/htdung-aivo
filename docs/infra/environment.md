# Environment Setup Guide

This guide explains every environment file of the AIVO monorepo: which file
holds which value, how the value reaches the code, and how the mobile app in
the development mode authenticates against the Auth Service that is already
deployed on the Cloudflare Worker.

The CI/CD side of the configuration lives in [CICD.md](./CICD.md). This
document is about the files on a developer machine.

---

## Table of contents

1. [The two kinds of environment](#the-two-kinds-of-environment)
2. [The file layout](#the-file-layout)
3. [Setup from a clean checkout](#setup-from-a-clean-checkout)
4. [The mobile app in the development mode](#the-mobile-app-in-the-development-mode)
5. [The API Worker](#the-api-worker)
6. [The web app](#the-web-app)
7. [How a value reaches the code](#how-a-value-reaches-the-code)
8. [The complete variable reference](#the-complete-variable-reference)
9. [The AI routing](#the-ai-routing)
10. [The subscription](#the-subscription)
11. [Verifying the setup](#verifying-the-setup)
12. [Troubleshooting](#troubleshooting)

---

## The two kinds of environment

AIVO runs the same code in several environments. Two things differ between
them, and they are configured in two different ways.

|            | Configuration source                     | Who reads it                  | Example                    |
| ---------- | ---------------------------------------- | ----------------------------- | -------------------------- |
| **Server** | Cloudflare Worker bindings and secrets   | The running Worker            | `AUTH_SESSION_SECRET`      |
| **Client** | Environment files, inlined at build time | The browser or the app bundle | `EXPO_PUBLIC_AIVO_API_URL` |

The distinction matters because of **who can read the value**:

- A Worker secret never leaves the Worker. It is set with
  `wrangler secret put` and is stored encrypted inside Cloudflare.
- A client variable is inlined into the JavaScript bundle. Anyone with the
  bundle can read it. A client variable is therefore always a public value:
  a base URL, a deep link, a build variant. Never put a secret in one.

The rule that follows from it:

> If a value has to be secret, it belongs to the API, not to a client.

---

## The file layout

Every environment file comes in a pair: a tracked **example** file that
documents the variables, and a git-ignored **local** file that holds the real
values. The example files are the single source of truth for "which variables
exist"; the local files are what the code actually reads.

| Tracked file                 | Local file               | Read by         | Holds                                  |
| ---------------------------- | ------------------------ | --------------- | -------------------------------------- |
| `.env.example`               | `.env.local`             | the Turbo tasks | the public addresses of the workspace  |
| `apps/api/.dev.vars.example` | `apps/api/.dev.vars`     | `wrangler dev`  | the secrets of the local Worker        |
| `apps/mobile/.env.example`   | `apps/mobile/.env.local` | the Expo CLI    | the public addresses of the mobile app |
| `apps/web/.env.example`      | `apps/web/.env.local`    | Vite            | the public address of the web app      |

The local files are never tracked. `git check-ignore` confirms it:

```bash
git check-ignore -v .env.local apps/api/.dev.vars \
  apps/mobile/.env.local apps/web/.env.local
```

### Which file does which tool read?

This is the part that trips people up, because the tools do not agree.

```text
┌──────────────────────────────────────────────────────────────┐
│ Turbo (pnpm dev, lint, test, build)                          │
│   reads  .env.local   at the workspace root                  │
│   → for the workspace level addresses (AIVO_API_URL, …)      │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ wrangler dev (apps/api)                                      │
│   reads  apps/api/.dev.vars  (not .env.local!)               │
│   → for the secrets and the bindings of the local Worker     │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ expo start / expo run:ios (apps/mobile)                      │
│   reads  apps/mobile/.env.local, .env.local, .env            │
│   → for the EXPO_PUBLIC_* variables of the app bundle        │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ vite dev / vite build (apps/web)                             │
│   reads  apps/web/.env.local, .env.local, .env               │
│   → for the NEXT_PUBLIC_* variables of the client bundle     │
└──────────────────────────────────────────────────────────────┘
```

`wrangler dev` reads **only** `.dev.vars`. A secret placed in
`apps/api/.env.local` is invisible to the local Worker. This is a deliberate
difference from Vite and the Expo CLI, and it keeps the Worker secrets in one
dedicated file.

### The loading order

The Expo CLI and Vite load several files. The later file wins:

```text
.env.<mode>.local   ← highest priority
.env.local
.env.<mode>
.env                ← lowest priority
```

The mode is `development` for `expo start` and `vite dev`, and `production`
for a release build. The `test` mode deliberately skips `.env.local`, so the
tests of a checkout behave the same for everyone.

Two more rules hold for both tools:

- **The shell environment wins over every file.** A variable that is already
  exported wins over the value in the file:

  ```bash
  EXPO_PUBLIC_AIVO_API_URL=https://api.example.com pnpm --filter mobile start
  ```

- **A change requires a restart.** The variables are read when the bundler
  starts and inlined into the bundle. Editing a file while the dev server
  runs has no effect until it is restarted.

---

## Setup from a clean checkout

```bash
# 1. Install the dependencies.
pnpm install

# 2. Create every local file from its tracked template.
cp .env.example .env.local
cp apps/api/.dev.vars.example apps/api/.dev.vars
cp apps/mobile/.env.example apps/mobile/.env.local
cp apps/web/.env.example apps/web/.env.local

# 3. Generate a session secret for the local Worker and put it into
#    apps/api/.dev.vars.
openssl rand -base64 48
```

Step 3 replaces the empty `AUTH_SESSION_SECRET=` line of
`apps/api/.dev.vars` with the generated value:

```bash
cd apps/api
sed -i '' "s|^AUTH_SESSION_SECRET=.*|AUTH_SESSION_SECRET=$(openssl rand -base64 48)|" .dev.vars
```

**Every environment needs its own session secret.** The secret hashes the
OTPs, the session tokens, the OAuth state and the exchange codes. A secret
that is shared between the local Worker and the deployed Worker lets a value
that was produced in one environment be replayed in the other. Generate one
per environment and never copy it around.

After this, the mobile and the web app work against the deployed API, and no
local API has to run for UI work:

```bash
pnpm --filter mobile start
pnpm --filter web dev
```

---

## The mobile app in the development mode

This is the default configuration of the repository, and it is the reason the
mobile app needs no local API.

The Auth Service already runs on the Cloudflare Worker. The development mode
of the app therefore points at the deployed address instead of at a local
port:

```text
apps/mobile/.env.local

EXPO_PUBLIC_AIVO_API_URL=https://api.aivo.website
EXPO_PUBLIC_AIVO_REDIRECT_URI=aivo://auth/callback
EXPO_PUBLIC_APP_VARIANT=development
```

### What this means in practice

| Question                       | Answer                                            |
| ------------------------------ | ------------------------------------------------- |
| Does the app need a local API? | No. It calls the deployed Worker.                 |
| Do local accounts exist?       | No. The app signs in against the real accounts.   |
| Do local D1 migrations matter? | Only for API work, not for the app.               |
| Does an OAuth login work?      | Yes, if the provider is configured on the Worker. |

### The deep link

`EXPO_PUBLIC_AIVO_REDIRECT_URI` is the deep link the Auth Service redirects
to after a successful OAuth login:

```text
aivo://auth/callback?code=<single-use code>
```

The app redeems the code once against `POST /auth/session/exchange` and
stores the session token in the device keychain.

The value **must** be present in the `AUTH_MOBILE_ALLOWED_REDIRECTS`
allowlist of the API. Otherwise the API rejects the post-authentication
redirect:

```jsonc
// apps/api/wrangler.jsonc
"vars": {
  "AUTH_MOBILE_ALLOWED_REDIRECTS": "aivo://auth/callback"
}
```

A deep link that is not in the allowlist is not a security problem, because
the API rejects it. It is a usability problem: the user lands on a broken
screen after a successful login.

### The scheme

The `aivo` scheme comes from `app.json`:

```jsonc
{
  "expo": {
    "scheme": "aivo",
  },
}
```

Changing the scheme means changing the value of
`EXPO_PUBLIC_AIVO_REDIRECT_URI` **and** the allowlist of the API, and it
means rebuilding the native app. A change to the scheme alone is not enough.

### The build variants

`EXPO_PUBLIC_APP_VARIANT` mirrors the value of the `env` block of the
matching profile in `apps/mobile/eas.json`:

```text
development   expo start, expo run:ios
preview       eas build --profile preview
production    eas build --profile production
```

The three EAS profiles carry the API URL and the deep link as well, so a
cloud build and a local run talk to the same service:

```jsonc
// apps/mobile/eas.json
"development": {
  "env": {
    "EXPO_PUBLIC_APP_VARIANT": "development",
    "EXPO_PUBLIC_AIVO_API_URL": "https://api.aivo.website",
    "EXPO_PUBLIC_AIVO_REDIRECT_URI": "aivo://auth/callback"
  }
}
```

### A local API instead of the deployed one

To work against a local Worker instead, point the variable at the local
port and run the Worker:

```bash
# apps/mobile/.env.local
EXPO_PUBLIC_AIVO_API_URL=http://localhost:8787
```

```bash
pnpm --filter api dev
```

Two things change with a local API:

- The accounts live in the local D1, so the local migrations have to be
  applied: `pnpm --filter api db:migrate:local`.
- The OAuth callback URLs change with the base URL, so the redirect URI that
  is registered in the Google Cloud Console and in the Meta dashboard has to
  match `http://localhost:8787`.

An iOS simulator reaches `localhost` directly. An Android emulator reaches
the host machine at `10.0.2.2` instead.

---

## The API Worker

### The local Worker

The local Worker reads `apps/api/.dev.vars`:

```text
apps/api/.dev.vars

AUTH_SESSION_SECRET=<generated>
AUTH_API_BASE_URL=http://localhost:8787
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
FACEBOOK_CLIENT_ID=
FACEBOOK_CLIENT_SECRET=
EMAIL_FROM=no-reply@mail.aivo.website
```

The variables fall into three groups.

**Required.** `AUTH_SESSION_SECRET` hashes the OTPs, the session tokens, the
OAuth state and the exchange codes. `AUTH_API_BASE_URL` builds the OAuth
callback URLs and decides whether the session cookie carries the `Secure`
attribute. Without them the authentication does not work at all.

**Optional, and they enable a feature.** A provider is only registered when
both of its values are present:

| Values                                          | Effect                      |
| ----------------------------------------------- | --------------------------- |
| `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET`     | The Google button works.    |
| `FACEBOOK_CLIENT_ID` + `FACEBOOK_CLIENT_SECRET` | The Facebook button works.  |
| `EMAIL_FROM`                                    | The OTP email is delivered. |

Without them the API answers with `INVALID_REQUEST` ("Unsupported sign-in
provider") or `AUTH_INTERNAL_ERROR`, because the provider was never
configured. That is the expected behaviour, not a bug.

The console setup that produces the two provider credentials is documented in
[oauth-setup.md](./oauth-setup.md).

**Tunable.** The vision models of the food scan and the image size limit are
plain values that can be changed without touching the code.

### The deployed Worker

The deployed Worker reads its configuration from Cloudflare, not from a file.
The secret files are written with `wrangler secret put`:

```bash
cd apps/api

# The HMAC secret. Generate a fresh one for every environment.
openssl rand -base64 48
pnpm exec wrangler secret put AUTH_SESSION_SECRET

# The public base URL of the deployment.
pnpm exec wrangler secret put AUTH_API_BASE_URL

# The sender address of the OTP emails.
pnpm exec wrangler secret put EMAIL_FROM

# The OAuth providers.
pnpm exec wrangler secret put GOOGLE_CLIENT_ID
pnpm exec wrangler secret put GOOGLE_CLIENT_SECRET
pnpm exec wrangler secret put FACEBOOK_CLIENT_ID
pnpm exec wrangler secret put FACEBOOK_CLIENT_SECRET
```

The provider credentials come from the Google Cloud Console and from the Meta
dashboard. The full walkthrough is in [oauth-setup.md](./oauth-setup.md).

`wrangler secret put` prompts for the value and never echoes it. Each command
creates a new version of the Worker, and the version becomes live as soon as
the upload finishes.

To see what the deployed Worker currently carries:

```bash
pnpm exec wrangler secret list
pnpm exec wrangler deployments list
```

The plain values — the lifetimes, the attempt limit, the cookie name and the
redirect allowlists — live in `apps/api/wrangler.jsonc` and are deployed with
the Worker.

### The OTP email

`EMAIL_FROM` must be an address on a domain that is enabled for Email
Sending in the Cloudflare account:

```bash
pnpm exec wrangler email sending list
pnpm exec wrangler email sending settings mail.aivo.website
```

The domain needs its DKIM, SPF and DMARC records. `wrangler email sending
dns get <domain>` prints them.

### A secret that is missing

A missing secret produces a generic error, because the API never exposes its
internal state:

```json
{
  "error": {
    "code": "AUTH_INTERNAL_ERROR",
    "message": "Something went wrong. Please try again."
  }
}
```

The way to find the cause is the Worker log, not the response:

```bash
pnpm exec wrangler tail
```

---

## The web app

The web app talks to the API with the session cookie, so it needs the API
address and the origin of the web app to be in the API's allowlist:

```text
apps/web/.env.local

NEXT_PUBLIC_AIVO_API_URL=https://api.aivo.website
```

```jsonc
// apps/api/wrangler.jsonc
"vars": {
  "AUTH_WEB_ALLOWED_REDIRECTS": "https://web.aivo.website,https://web.htdung-aivo.workers.dev,http://localhost:5173,http://localhost:3000"
}
```

The origin of the web app has to be in `AUTH_WEB_ALLOWED_REDIRECTS`. The
value is used twice: it is the CORS allowlist and it is the allowlist of the
post-authentication redirect.

The deployed API serves both the local web app and the deployed one, so both
origins have to be listed. A missing origin does not produce an error: the
redirect falls back to the first entry of the allowlist, which sends the
visitor to the first entry after a sign-in. The first entry is therefore the
production web app, never a local development origin.

The value is inlined into the client bundle at build time, so a deployment
without `NEXT_PUBLIC_AIVO_API_URL` ships a bundle that calls
`http://localhost:8787` and fails on every request. The release pipeline
exports it; see [CICD.md](./CICD.md) section 8.

---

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
| `AUTH_WEB_ALLOWED_REDIRECTS`            | `https://web.aivo.website,https://web.htdung-aivo.workers.dev,http://localhost:5173,http://localhost:3000` | The web redirect allowlist, and the CORS allowlist.     |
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
