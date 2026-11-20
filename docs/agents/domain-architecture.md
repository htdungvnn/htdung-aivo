# Authentication, AI routing and subscription architecture

> [← AGENTS.md](../../AGENTS.md) · [All agent instructions](README.md)

This file is part of the instructions of the coding agents. The rules of the root `AGENTS.md` always apply.

# 20. Authentication Architecture

The authentication system is implemented per `docs/features/auth/README.md`.

## Supported Methods

Only three methods exist: Google OAuth, Facebook OAuth and Email OTP.

Do not add password login, password reset, Apple login, phone OTP or magic links.

## Ownership

`apps/api` is the only authentication authority.

- `apps/api/src/features/auth/` — routes, services, providers, repositories
- `packages/types` — shared contracts (`AuthUser`, `AuthErrorCode`, …)
- `packages/validation` — shared zod schemas
- `apps/web` — UI only; session travels in an HttpOnly cookie
- `apps/mobile` — UI only; session travels as a bearer token stored in SecureStore

Never duplicate authentication decisions in a client.

## Endpoints

```text
POST /auth/email/otp/request
POST /auth/email/otp/verify
GET  /auth/oauth/:provider
GET  /auth/oauth/:provider/callback
POST /auth/session/exchange
GET  /auth/session
POST /auth/logout
```

## Hard Rules

- The API never returns an OTP, an OTP hash, an OAuth access token, a session token to a web client, or any provider secret.
- The mobile client stores the session token in `expo-secure-store` with `WHEN_UNLOCKED_THIS_DEVICE_ONLY`. Never use `AsyncStorage` or `localStorage` for it.
- The mobile OAuth redirect is `aivo://auth/callback`. The code in the deep link is single use.
- On Android the same deep link arrives twice; the exchange is deduplicated so the code is redeemed once.
- Redirect destinations are always validated against the server-side allowlist.
- OAuth `state` is stored hashed, expires quickly and is consumed once.
- OTP requests return a generic `{ "success": true }` so account existence is never revealed.
- OTP requests are rate limited per email and per IP, and the resend cooldown applies per email.
- The OTP email is delivered before the challenge is stored, so a failed delivery never locks the user out.

## Configuration

Auth settings come from Worker bindings and secrets, never from source constants.

```bash
pnpm --filter api cf-typegen      # refresh binding types
pnpm --filter api db:migrate:local
```

Copy `apps/api/.dev.vars.example` to `apps/api/.dev.vars` for local secrets. `.dev.vars` is git-ignored.

| Binding                                         | Purpose                                                                   |
| ----------------------------------------------- | ------------------------------------------------------------------------- |
| `AUTH_SESSION_SECRET`                           | HMAC secret for OTP, session token, OAuth state and exchange code hashing |
| `AUTH_API_BASE_URL`                             | Public base URL used to build OAuth callback URLs                         |
| `AUTH_SESSION_TTL_MINUTES`                      | Session lifetime                                                          |
| `AUTH_OTP_TTL_MINUTES`                          | OTP lifetime                                                              |
| `AUTH_OTP_MAX_ATTEMPTS`                         | OTP attempt limit                                                         |
| `AUTH_OTP_RESEND_COOLDOWN_SECONDS`              | OTP resend cooldown                                                       |
| `AUTH_OAUTH_STATE_TTL_SECONDS`                  | OAuth state lifetime                                                      |
| `AUTH_EXCHANGE_CODE_TTL_SECONDS`                | Exchange code lifetime                                                    |
| `AUTH_SESSION_COOKIE_NAME`                      | Web session cookie name                                                   |
| `AUTH_WEB_ALLOWED_REDIRECTS`                    | Comma-separated web redirect allowlist                                    |
| `AUTH_MOBILE_ALLOWED_REDIRECTS`                 | Comma-separated mobile deep-link allowlist                                |
| `AUTH_FACEBOOK_SCOPES`                          | Comma-separated Facebook consent scopes                                   |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`     | Enable Google OAuth                                                       |
| `FACEBOOK_CLIENT_ID` / `FACEBOOK_CLIENT_SECRET` | Enable Facebook OAuth                                                     |
| `EMAIL_FROM`                                    | Enable OTP email delivery                                                 |

The clients read their own configuration from environment files.

| Variable                        | App    | Purpose                                             |
| ------------------------------- | ------ | --------------------------------------------------- |
| `EXPO_PUBLIC_AIVO_API_URL`      | mobile | Base URL of the AIVO API                            |
| `EXPO_PUBLIC_AIVO_REDIRECT_URI` | mobile | Deep link the API redirects to after an OAuth login |
| `NEXT_PUBLIC_AIVO_API_URL`      | web    | Base URL of the AIVO API                            |

The tracked templates are `apps/mobile/.env.example`, `apps/web/.env.example` and `apps/api/.dev.vars.example`. The local files (`apps/mobile/.env.local`, `apps/web/.env.local`, `apps/api/.dev.vars`) are git-ignored. In the development mode the mobile app talks to the Auth Service that is already deployed on the Worker.

The complete environment guide lives in `docs/infra/environment/README.md`. It documents which tool reads which file, the loading order, the deep link allowlist and the troubleshooting steps.

## Error Codes

The API always answers with `{ "error": { "code": "...", "message": "..." } }`.

```text
INVALID_REQUEST
RATE_LIMITED
OTP_INVALID
OTP_EXPIRED
OTP_ATTEMPTS_EXCEEDED
OAUTH_FAILED
OAUTH_STATE_INVALID
SESSION_INVALID
SESSION_EXPIRED
AUTH_INTERNAL_ERROR
```

`SESSION_INVALID` on `GET /auth/session` means "not signed in" and must not be rendered as an error banner.

---

# 21. AI Routing Architecture

The AI of AIVO goes through one router, implemented per `docs/features/ai-routing/README.md`.

## Ownership

- `packages/ai` — the pure routing logic: the registry, the policies, the budgets, the escalation ladder and the cost estimation.
- `apps/api/src/features/ai/ai-models.config.ts` — the identifiers and the prices of the models. The only file that names a model.
- `apps/api/src/features/ai/ai.config.ts` — the resolution of the configuration from the Worker bindings.
- `apps/api/src/features/ai/ai.router.ts` — the execution, the fallback chain and the usage logging.
- `apps/api/src/features/ai/ai-gate.ts` — the switch that stops every call to a model.
- `apps/api/src/features/ai/ai-control.routes.ts` — the internal endpoints that turn the switch.
- `apps/api/src/db/repositories/ai-usage.repository.ts` — the persistence of the usage.
- `apps/api/src/db/repositories/ai-control.repository.ts` — the persistence of the switch.

A feature never names a model. It names a feature and a task, and the policy of that pair resolves the tier.

## Tiers

```text
CHEAP_TEXT  →  BALANCED_TEXT  →  STRONG_REASONING
VISION  →  EMBEDDING  →  SAFETY
```

The specialized tiers never climb the ladder: a vision request never runs on a text model.

## Hard Rules

- A feature without a policy is refused. The router never guesses the budget of a feature.
- The budget of a task is relative to the price of the cheapest model of its tier, so a change of the prices never invalidates it.
- An answer is validated against the schema of the task and against its business rule. An unusable answer escalates; it is never returned as is.
- The router never throws: a failure is a result, so the caller always keeps its deterministic fallback.
- The chain of the fallback is finite. A request never runs more than `AI_MAX_ATTEMPTS` model calls.
- Every inference is recorded in the `ai_usage` table with the tokens, the cost and the reason of a failure. The rows never hold a prompt and never hold an answer.
- The usage is an observation: a failed write never breaks the answer of the user.
- The gate is checked before every model call. A closed gate returns `AI_DISABLED` and records no usage row, so a stopped AI costs nothing.

## The Gate

The gate decides whether a model may run. It answers with one of three reasons.

| Reason         | Meaning                                                       |
| -------------- | ------------------------------------------------------------- |
| `MANUAL`       | An operator turned the AI off.                                |
| `DAILY_BUDGET` | The spending of the day reached `AI_DAILY_BUDGET_USD`.       |
| `null`         | The AI may run.                                               |

The decision is cached for thirty seconds, so a burst of requests reads the
table once instead of once per request.

## The Internal Endpoints

An operator can stop and start the AI without a deployment. The endpoints
are protected by the bearer token `AI_ADMIN_TOKEN`, compared in constant
time.

```text
GET  /internal/ai/status
POST /internal/ai/disable
POST /internal/ai/enable
```

Without `AI_ADMIN_TOKEN` the endpoints answer `404`, so they never disclose
their existence. They are excluded from the OpenAPI document and from the
CORS middleware.

## Configuration

| Binding               | Purpose                                                          |
| --------------------- | ---------------------------------------------------------------- |
| `AI_GATEWAY_ID`       | The AI Gateway every inference goes through. Optional.           |
| `AI_MAX_ATTEMPTS`     | The largest number of model calls of one request. Defaults to 3. |
| `AI_TIMEOUT_MS`       | The longest wait of one model call. Defaults to 8000.            |
| `AI_DEADLINE_MS`      | The longest duration of a whole request. Defaults to 20000.      |
| `AI_MODEL_<TIER>_<N>` | Overrides the model of the position `N` of the tier.             |
| `AI_DAILY_BUDGET_USD` | The automatic daily limit of the spending. Defaults to `0.11`. `0` removes the limit. |
| `AI_ADMIN_TOKEN`      | The secret of the internal switch of the AI. Optional: without it the internal endpoints stay off. |

---

# 22. Subscription Architecture

The subscription is implemented per `docs/features/subscription/README.md`.

## Ownership

- `apps/api/src/features/billing/billing.config.ts` — the plan catalogue: the plans, the prices, the entitlements and the price versions.
- `apps/api/src/features/billing/billing.service.ts` — the resolution of the subscription, the trial and the usage.
- `apps/api/src/features/billing/billing.guard.ts` — the entitlement check of a feature.
- `apps/api/src/features/billing/billing.provider.ts` — the abstraction of a payment provider.
- `packages/types/src/subscription.ts` — the shared contracts.
- `packages/validation/src/subscription.ts` — the shared validation.
- `apps/web/src/features/billing/` and `apps/mobile/src/features/billing/` — UI only.

The API is the only authority of a paid access. The clients read the entitlements and render the paywall they describe.

## Hard Rules

- The entitlement is resolved on the server on every guarded request. A client that lies about its plan gets nothing.
- The quota is consumed atomically, so two concurrent requests never exceed the limit.
- An expensive operation reserves the quota before it runs and releases it when it fails, so a failed provider call never costs the user a unit.
- The trial starts after the onboarding, once per user, without a card. It is never granted twice and never extended by a retry.
- An expired trial or a downgrade falls back to `FREE` and never deletes a single measurement.
- Health safety is never paywalled. The safety paths never go through the guard.
- The prices live in the plan catalogue with a `priceVersion`. The clients read them from `GET /billing/plans`.
- The quota windows are owned by the server: a week starts on a Monday and a month is a calendar month, both in UTC.

## Endpoints

```text
GET  /billing/plans
GET  /billing/subscription
GET  /billing/entitlements
GET  /billing/usage
GET  /billing/trial
POST /billing/checkout
POST /billing/portal
POST /billing/cancel
POST /billing/resume
POST /billing/restore
POST /billing/webhooks/sepay
```

## Error Codes

```text
INVALID_REQUEST
BILLING_SUBSCRIPTION_NOT_FOUND
BILLING_PLAN_NOT_FOUND
BILLING_FEATURE_LOCKED
BILLING_QUOTA_EXCEEDED
BILLING_PROVIDER_UNAVAILABLE
BILLING_TRIAL_ALREADY_USED
BILLING_NOTHING_TO_CANCEL
BILLING_INTERNAL_ERROR
```

`BILLING_FEATURE_LOCKED` means the plan does not carry the feature (403). `BILLING_QUOTA_EXCEEDED` means the quota of the window is exhausted (402). The client builds the upgrade prompt from the two codes, never from the message.

## Configuration

| Binding                       | Purpose                                      |
| ----------------------------- | -------------------------------------------- |
| `BILLING_TRIAL_DAYS`          | The number of days of the trial of AIVO Pro. |
| `BILLING_DEFAULT_TIMEZONE`    | The timezone of the billing windows.         |
| `BILLING_EVENT_HISTORY_LIMIT` | The number of subscription events returned.  |

The payment gateway is SePay (`billing.sepay.provider.ts`), behind `PaymentProviderAdapter`: a prepaid month or year bought on the web. The plan is granted only by the IPN `POST /billing/webhooks/sepay` (authenticated by `X-Secret-Key`, applied once per invoice), never by a client. Without `SEPAY_MERCHANT_ID` and `SEPAY_SECRET_KEY` the checkout answers `BILLING_PROVIDER_UNAVAILABLE` (501). The mobile channels are refused: the stores require in-app purchase.

The trial is granted once per account, OAuth identity, email and phone number (`trial_claim`, HMAC keys only).

| Binding                | Purpose                                        |
| ---------------------- | ---------------------------------------------- |
| `SEPAY_MERCHANT_ID`    | The merchant id of SePay (var).                |
| `SEPAY_SECRET_KEY`     | Signs the checkout form (secret).              |
| `SEPAY_IPN_SECRET_KEY` | Authenticates the IPN (secret).                |
| `SEPAY_ENV`            | `sandbox` or `production`.                     |
| `BILLING_RETURN_URL`   | The web page SePay sends the customer back to. |
