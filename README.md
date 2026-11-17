# AIVO

**Vietnam-first AI fitness, nutrition and wellness platform.**

AIVO connects nutrition, training and progress into a single personalized plan,
then lets an AI Coach adapt that plan over time.

|            |                                                                                               |
| ---------- | --------------------------------------------------------------------------------------------- |
| Stack      | TypeScript (strict) · Turborepo · pnpm                                                        |
| Runtime    | Node.js >= 24                                                                                 |
| Deployment | Cloudflare Workers (API, D1, Workers AI) · Cloudflare Workers via vinext (Web) · EAS (Mobile) |

---

## Table of contents

- [Overview](#overview)
- [Repository layout](#repository-layout)
- [Applications](#applications)
- [Shared packages](#shared-packages)
- [Features](#features)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Database](#database)
- [Scripts](#scripts)
- [CI/CD](#cicd)
- [Conventions](#conventions)

---

## Overview

AIVO is organized as a Turborepo monorepo with three applications and a set of
shared packages.

```text
mobile ─┐
        ├──> API ──> feature service ──> repository ──> D1 / Workers AI
web ────┘
```

- **Mobile and Web are UI clients.** They never touch the database and never
  make an authentication decision of their own.
- **The API is the only authority** for business logic, authentication and
  authorization.
- **Shared packages** hold the types, the validation schemas, the units and the
  domain content that the clients and the API agree on.

---

## Repository layout

```text
htdung-aivo/
├── apps/
│   ├── api/            Hono on Cloudflare Workers
│   ├── mobile/         Expo + React Native
│   └── web/            Next.js (via vinext, deployed to Cloudflare Workers)
├── packages/
│   ├── types/          Shared TypeScript contracts
│   ├── validation/     Shared Zod schemas
│   ├── units/          Unit conversion and formatting
│   ├── analytics/      The deterministic calculation engine
│   ├── ai/             The model registry, the policies and the cost routing
│   ├── navigation/     The destinations, the routes and the quick actions
│   ├── i18n/           The locales, the dictionaries and the formatters
│   ├── theme/          The color tokens of both themes
│   ├── nutrition-content/  Nutrition domain logic and Vietnamese food data
│   ├── onboarding-content/  Onboarding steps, options and copy
│   ├── coach-content/  Exercise geometry, the tracker and the feedback rules
│   ├── ui/             Shared React components
│   ├── eslint-config/  Shared ESLint configuration
│   └── typescript-config/  Shared tsconfig bases
├── docs/
│   ├── features/       Feature specifications (source of truth)
│   ├── plans/          Implementation plans
│   ├── environment.md  Environment setup guide
│   ├── oauth-setup.md  Google and Facebook OAuth setup guide
│   └── CICD.md         CI/CD runbook
└── turbo.json          Task graph
```

---

## Applications

### `apps/api` — Hono on Cloudflare Workers

The backend and the only place where business rules live.

- Request flow: `route → middleware → validation → service → repository`.
- Bindings: `DB` (D1), `AI` (Workers AI), `EMAIL` (email delivery).
- Endpoints are documented with an OpenAPI 3.1 document that is built from the
  route specifications of the features, so the document always matches the
  routes the Worker actually serves.

| Endpoint        | Content                                |
| --------------- | -------------------------------------- |
| `/health`       | Liveness and deployed version          |
| `/openapi.json` | The OpenAPI 3.1 document               |
| `/docs`         | The interactive API reference (Scalar) |

Feature routes:

| Prefix          | Feature                                   |
| --------------- | ----------------------------------------- |
| `/auth/*`       | Authentication: OAuth, Email OTP, session |
| `/onboarding/*` | Onboarding state, saving and completion   |
| `/nutrition/*`  | Scan, diary, recommendations, meal plans  |
| `/coach/*`      | Workout sessions, body state, advice       |
| `/body/*`       | The measurements of the weight             |
| `/analysis/*`   | The metrics, the trends and the insights   |
| `/dashboard/*`  | The summary of the day                     |
| `/missions/*`   | The daily missions, the XP and the streak  |
| `/schedule/*`   | The day and the week of the user           |
| `/reports/*`    | The weekly report and its preferences      |
| `/billing/*`    | The plans, the subscription and the usage  |

```bash
pnpm --filter api dev              # local Worker on :8787
pnpm --filter api cf-typegen       # refresh the binding types
pnpm --filter api db:migrate:local # apply the migrations to local D1
```

### `apps/mobile` — Expo + React Native

The iOS and Android client, built with Expo Router.

```text
src/app/
├── (auth)/        login, verify-otp
├── (onboarding)/  onboarding flow
├── (tabs)/        home, plan, coach, progress, profile
└── auth/          OAuth deep-link callback

src/features/
├── auth/          api client, hooks, OAuth exchange, secure storage
├── onboarding/    api client, guard, hooks, screens
├── dashboard/     the screen of the day and its view model
├── analysis/      the charts and the dimensions of the progress
├── missions/      the daily missions and the streak
├── schedule/      the day and the week
├── nutrition/     api client, hooks, scan, screens
├── coach/         the realtime tracking, the recording and the sessions
├── weekly-report/ the history and the report
├── navigation/    the shell, the destinations and the quick actions
├── settings/      the theme, the locale and the voice preferences
└── billing/       the api client, the hook and the subscription screen
```

- The session token lives in `expo-secure-store` with
  `WHEN_UNLOCKED_THIS_DEVICE_ONLY`.
- The OAuth redirect is `aivo://auth/callback`; the code inside it is single use.

```bash
pnpm --filter mobile start
```

### `apps/web` — Next.js

The browser client, built with the Next.js App Router.

```text
app/
├── page.tsx                 the landing page
├── login/                   the login screen
├── verify/                  the OTP verification screen
├── onboarding/              the onboarding flow
└── (app)/                   the signed-in area, behind the session guard
    ├── home/                the dashboard of the day
    ├── plan/                the day, the week and the nutrition
    ├── coach/               the coach dashboard
    ├── progress/            the analysis, the streak and the reports
    └── profile/             the profile, the settings and the subscription

src/features/
├── auth/          session restore and the login screen
├── landing/       the landing page components
├── onboarding/    the onboarding flow
├── nutrition/     scan flow, nutrition home, recommendations, meal plan
├── dashboard/     the screen of the day and its view model
├── analysis/      the charts and the dimensions of the progress
├── missions/      the daily missions and the streak
├── schedule/      the day and the week
├── coach/         the coach dashboard
├── weekly-report/ the history and the report
├── navigation/    the shell, the destinations and the quick actions
├── settings/      the theme, the locale and the settings menu
└── billing/       the api client, the view model and the subscription screen
```

- The session travels in an `HttpOnly` cookie, so the token never reaches
  JavaScript.
- Redirect destinations are always validated against the server-side
  allowlist.

```bash
pnpm --filter web dev
pnpm --filter web deploy   # deploy to Cloudflare Workers
```

---

## Shared packages

| Package                    | Purpose                                                      |
| -------------------------- | ------------------------------------------------------------ |
| `@aivo/types`              | Shared TypeScript contracts (`AuthUser`, `AuthErrorCode`, …) |
| `@aivo/validation`         | Shared Zod request and domain schemas                        |
| `@aivo/units`              | Metric and imperial unit conversion and formatting           |
| `@aivo/analytics`          | The deterministic calculation engine of every metric        |
| `@aivo/ai`                | The model registry, the feature policies and the cost routing |
| `@aivo/navigation`         | The destinations, the route tree and the quick actions       |
| `@aivo/i18n`               | The locales, the dictionaries and the formatters             |
| `@aivo/theme`              | The color tokens of the dark and the light theme             |
| `@aivo/nutrition-content`  | Nutrition calculation, Vietnamese food data, meal copy       |
| `@aivo/onboarding-content` | Onboarding steps, option sets and copy                       |
| `@aivo/coach-content`      | Exercise geometry, the rep tracker and the feedback rules    |
| `@aivo/ui`                 | Shared React components                                      |
| `@aivo/eslint-config`      | Shared ESLint configuration                                  |
| `@aivo/typescript-config`  | Shared `tsconfig.json` bases                                 |

Shared packages never import from an application.

---

## Features

The specifications under [`docs/features/`](./docs/features) are the source of
truth for product behavior. Each feature specification lists its own goals,
flow, API design, data model, security requirements, UI states, acceptance
criteria and definition of done.

| Feature                | Specification                                                      | Status             |
| ---------------------- | ------------------------------------------------------------------ | ------------------ |
| Authentication         | [docs/features/auth.md](./docs/features/auth.md)                   | Implemented        |
| Onboarding             | [docs/features/onboarding.md](./docs/features/onboarding.md)       | Implemented        |
| Nutrition              | [docs/features/nutrion.md](./docs/features/nutrion.md)             | Implemented        |
| Landing page           | [docs/features/landing-page.md](./docs/features/landing-page.md)   | Implemented        |
| API reference          | [docs/features/api-reference.md](./docs/features/api-reference.md) | Implemented        |
| Navigation             | [docs/features/navigation.md](./docs/features/navigation.md)       | Implemented        |
| Dashboard              | [docs/features/dashboard.md](./docs/features/dashboard.md)         | Implemented (MVP)  |
| Analysis & Insights    | [docs/features/analysis.md](./docs/features/analysis.md)           | Implemented        |
| Daily Missions & Streak| [docs/features/daily-missions-streak.md](./docs/features/daily-missions-streak.md) | Implemented (Phase 1) |
| Schedule               | [docs/features/schedule.md](./docs/features/schedule.md)           | Implemented (Phase 1) |
| Weekly Report          | [docs/features/weekly-report.md](./docs/features/weekly-report.md) | Implemented (Phase 1) |
| Dark mode & i18n       | [docs/features/dark-mode-localization.md](./docs/features/dark-mode-localization.md) | Implemented |
| Branding               | [docs/features/branding.md](./docs/features/branding.md)           | Implemented        |
| AI Coach               | [docs/features/coach-ai.md](./docs/features/coach-ai.md)           | Implemented (Phase 1) |
| AI model routing       | [docs/features/ai-routing.md](./docs/features/ai-routing.md)       | Implemented (Phase 1) |
| Subscription           | [docs/features/subscription.md](./docs/features/subscription.md)   | Implemented (Phase 1) |

### Authentication

The only supported methods are **Google OAuth**, **Facebook OAuth** and
**Email OTP**. There is no password login, no password reset, no Apple login,
no phone OTP and no magic link.

- The API is the only authentication authority.
- The API never returns an OTP, an OTP hash, an OAuth access token, a session
  token to a web client, or any provider secret.
- OTP requests answer with a generic `{ "success": true }`, so account
  existence is never revealed.
- OTPs expire, OTP verification attempts are limited, and OTP requests are
  rate limited per email and per IP.
- OAuth `state` is stored hashed, expires quickly and is consumed once.
- The session travels as an `HttpOnly` cookie on Web and as a bearer token in
  `expo-secure-store` on Mobile.

```text
POST /auth/email/otp/request
POST /auth/email/otp/verify
GET  /auth/oauth/:provider
GET  /auth/oauth/:provider/callback
POST /auth/session/exchange
GET  /auth/session
POST /auth/logout
```

Errors always use one shape:

```json
{ "error": { "code": "OTP_EXPIRED", "message": "..." } }
```

### Onboarding

Collects the minimum information needed to build an initial personalized plan:
goal, age, physiological input, body profile, target weight, activity level,
training experience, equipment, training preferences, nutrition style, food
restrictions, lifestyle and sleep.

- The flow resumes after a restart and keeps its progress locally.
- The API owns the onboarding state machine; the clients only render it.
- Health and body data are treated as sensitive user data.

```text
GET  /onboarding
PUT  /onboarding
POST /onboarding/dismiss
POST /onboarding/complete
```

### Nutrition

Photo capture, AI food recognition, nutrition estimation, manual confirmation
and correction, daily tracking, meal recommendations, budget and time aware
recommendations, and weekly meal planning.

- The food scan uses Cloudflare Workers AI vision models. The model identifiers
  live in the environment, so a model can be replaced without touching the
  domain logic.
- A fast model handles the common case, a standard model the harder photos,
  and a fallback model is used when both others fail.
- The user confirms the analysis and can correct any value before it is saved.
- Recommendations are constrained by budget, time and goal.

```text
POST   /nutrition/scans
GET    /nutrition/scans/:id
GET    /nutrition/today
GET    /nutrition/history
GET    /nutrition/foods
POST   /nutrition/meals
PUT    /nutrition/meals/:id
DELETE /nutrition/meals/:id
POST   /nutrition/recommendations
POST   /nutrition/meal-plans
GET    /nutrition/meal-plans
GET    /nutrition/meal-plans/:id
POST   /nutrition/meal-plans/:id/meals/:mealId/replace
POST   /nutrition/meal-plans/:id/meals/:mealId/complete
```

### Landing page

The public marketing page. Mobile-first, premium, and built to communicate the
value loop of AIVO: understand the user → build a personal plan → connect
nutrition, training and progress → let the AI Coach adapt the plan.

### API reference

The API is documented with an OpenAPI 3.1 document and an interactive reference.

| URL             | Content                                |
| --------------- | -------------------------------------- |
| `/openapi.json` | The OpenAPI 3.1 document               |
| `/docs`         | The interactive API reference (Scalar) |

Both are served by the Worker in every environment:

```text
local      http://localhost:8787/docs
preview    https://<preview-host>/docs
production https://api.aivo.website/docs
```

### AI Coach

Two deliberately separated loops.

- The **realtime workout coach** runs entirely on the device: MediaPipe pose
  detection, local feature extraction, an exercise state machine, formula-based
  form analysis, a rule engine and on-device text-to-speech. The realtime loop
  never depends on an LLM and keeps working offline.
- The **post-workout coach** runs on the server: the session summary, the body
  state, the load and recovery signals, the recommendations and the adaptation
  of the future plan, using Workers AI.

```text
POST /coach/workout-sessions
GET  /coach/workout-sessions
GET  /coach/workout-sessions/:sessionId
GET  /coach/body-state
GET  /coach/recommendations
```

### Analysis & Insights

The numerical intelligence layer. It turns the raw measurements into trends,
goal progress, recovery estimates and insights.

Every number is calculated by deterministic code in `@aivo/analytics`. The AI
Coach may explain a number afterwards, but it never produces one.

```text
GET /analysis/overview
GET /analysis/body
GET /analysis/nutrition
GET /analysis/workouts
GET /analysis/movement
GET /analysis/recovery
GET /analysis/insights
```

### Body

The measurements of the weight of the user. They are the source of the body
metrics of the analysis.

```text
POST /body/measurements
GET  /body/measurements
```

### Dashboard

The summary of the day. One request answers everything the screen shows.

```text
GET /dashboard
```

### Daily Missions & Streak

Turns healthy behaviors into small daily objectives: the missions of the day,
the XP, the daily goal, the current and the longest streak, the streak
calendar, the streak freeze and the levels.

```text
GET  /missions/today
GET  /missions/calendar
GET  /missions/streak
POST /missions/:id/complete
```

### Schedule

A planner that produces the day and the week of the user from the profile, the
goals, the availability, the history and the preferences — not a calendar. It
also detects the conflicts of a day, moves or skips an activity and explains
why an activity sits where it sits.

```text
GET  /schedule/today
GET  /schedule/week
GET  /schedule/preferences
PUT  /schedule/preferences
POST /schedule/items
PUT  /schedule/items/:id
POST /schedule/items/:id/move
POST /schedule/items/:id/skip
```

### Weekly Report

The weekly summary of the training, the nutrition, the activity, the recovery,
the missions and the goal, with a comparison with the week before, an AI
narrative, the delivery by email and the in-app report.

```text
GET  /reports
GET  /reports/latest
GET  /reports/preferences
PUT  /reports/preferences
GET  /reports/:id
```

### Subscription

The freemium model of AIVO: three plans, a 7-day Pro trial and the
server-side resolution of the entitlements.

- The plan catalogue lives in the API. The clients read the prices from
  `GET /billing/plans`, so a price is never hardcoded in a client.
- A paid access is decided by the server on every guarded request. A client
  that lies about its plan gets nothing.
- The quota of an expensive operation is reserved before it runs and released
  when it fails, so a failed provider call never costs the user a unit.
- The trial starts after the onboarding, once per user, without a card. An
  expired trial falls back to Free and never deletes a single measurement.
- Health safety is never paywalled: the safety paths work on every plan.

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
```

### AI model routing

Every inference of AIVO goes through one router. A feature describes what it
needs; the router resolves the cheapest model that satisfies the description,
runs it, validates the answer, escalates to a stronger model when the answer
is unusable and records what the inference cost.

- The model identifiers and their prices live in one file,
  `apps/api/src/features/ai/ai-models.config.ts`. A feature never names a
  model.
- The tiers are `CHEAP_TEXT`, `BALANCED_TEXT`, `STRONG_REASONING`, `VISION`,
  `EMBEDDING` and `SAFETY`.
- The budget of a task is relative to the price of the cheapest model of its
  tier, so a change of the prices never invalidates it.
- The usage of every inference is recorded in D1, with the tokens, the cost
  and the reason of a failure. The rows hold no content.

### Navigation

The navigation is organized around **user intent**, not around features. Five
destinations, each answering one question:

```text
Home (what matters today) | Plan (what should I do) | Coach (what and why)
Progress (am I getting better) | Profile (how is AIVO configured for me)
```

The route tree lives in `@aivo/navigation` and is shared by both clients. A
route whose feature is not implemented yet answers with a placeholder screen
instead of a 404, so a deep link never leads nowhere.

---

## Architecture

### Dependency direction

```text
mobile ─┐
        ├──> API ──> service / domain ──> repository ──> database
web ────┘
```

Never allowed:

- `mobile → database`
- `browser → private database`

Business rules are never duplicated between the mobile client, the web client
and the API. Reusable logic belongs in a shared package.

### Security

- No secrets in the source. Auth settings come from Worker bindings and
  secrets, never from source constants.
- Every external input is validated with the shared Zod schemas.
- Authentication and authorization are separate concerns. A valid session
  never implies access to a resource.
- Internal errors are never returned to the client.
- Health, nutrition, weight and progress data are treated as sensitive.

---

## Getting started

### Prerequisites

- Node.js >= 24
- pnpm 11
- A Cloudflare account for the API (optional for the clients alone)

### Install

```bash
pnpm install
```

### Configure

```bash
cp .env.example .env.local
cp apps/api/.dev.vars.example apps/api/.dev.vars
cp apps/web/.env.example apps/web/.env.local
cp apps/mobile/.env.example apps/mobile/.env.local
```

Generate a session secret for the API:

```bash
openssl rand -base64 48
```

The mobile and the web clients can talk to an already deployed Worker, so a
local API is not required for UI work.

The full walkthrough is in [docs/infra/environment.md](./docs/infra/environment.md).

### Run

```bash
pnpm dev                              # every app at once
pnpm --filter api dev                 # the Worker only
pnpm --filter web dev                 # the web client only
pnpm --filter mobile start            # the mobile client only
```

### Verify

```bash
pnpm lint
pnpm check-types
pnpm test
pnpm build
```

---

## Environment variables

The apps read their environment from local files. Every `.env*` file that
holds a secret is git-ignored.

The complete guide, including which tool reads which file and how the mobile
app in the development mode reaches the deployed Worker, lives in
[docs/infra/environment.md](./docs/infra/environment.md).

| File                     | Purpose                                            |
| ------------------------ | -------------------------------------------------- |
| `.env.local`             | The Turbo tasks of the whole workspace             |
| `apps/api/.dev.vars`     | The secrets and the bindings of the local Worker   |
| `apps/web/.env.local`    | The `NEXT_PUBLIC_*` variables of the web client    |
| `apps/mobile/.env.local` | The `EXPO_PUBLIC_*` variables of the mobile client |

### API bindings and secrets

| Binding                                         | Purpose                                                                   |
| ----------------------------------------------- | ------------------------------------------------------------------------- |
| `AUTH_SESSION_SECRET`                           | HMAC secret for OTP, session token, OAuth state and exchange code hashing |
| `AUTH_API_BASE_URL`                             | Public base URL used to build the OAuth callback URLs                     |
| `AUTH_SESSION_TTL_MINUTES`                      | Session lifetime                                                          |
| `AUTH_OTP_TTL_MINUTES`                          | OTP lifetime                                                              |
| `AUTH_OTP_MAX_ATTEMPTS`                         | OTP attempt limit                                                         |
| `AUTH_OTP_RESEND_COOLDOWN_SECONDS`              | OTP resend cooldown                                                       |
| `AUTH_OAUTH_STATE_TTL_SECONDS`                  | OAuth state lifetime                                                      |
| `AUTH_EXCHANGE_CODE_TTL_SECONDS`                | Exchange code lifetime                                                    |
| `AUTH_SESSION_COOKIE_NAME`                      | Web session cookie name                                                   |
| `AUTH_WEB_ALLOWED_REDIRECTS`                    | Comma-separated web redirect allowlist                                    |
| `AUTH_MOBILE_ALLOWED_REDIRECTS`                 | Comma-separated mobile deep-link allowlist                                |
| `AUTH_FACEBOOK_SCOPES`                         | Comma-separated Facebook consent scopes                                   |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`     | Enable Google OAuth                                                       |
| `FACEBOOK_CLIENT_ID` / `FACEBOOK_CLIENT_SECRET` | Enable Facebook OAuth                                                     |
| `EMAIL_FROM`                                    | Enable OTP email delivery                                                 |
| `NUTRITION_VISION_CONFIDENCE_THRESHOLD`         | The confidence below which the analysis needs a review                    |
| `NUTRITION_MAX_IMAGE_BYTES`                     | The largest accepted photo                                                |
| `COACH_CONFIDENCE_THRESHOLD`                    | The confidence below which the coach asks for a review                    |
| `ANALYSIS_DEFAULT_TIMEZONE`                     | The timezone of the analysis when the client sends none                   |
| `ANALYSIS_OVERVIEW_INSIGHT_LIMIT`               | The number of insights the overview returns                               |
| `ANALYSIS_COMPLETENESS_TARGET`                  | The share of a period a day must cover to count as complete               |
| `DASHBOARD_DEFAULT_TIMEZONE`                    | The timezone of the dashboard when the client sends none                  |
| `DASHBOARD_INSIGHT_LIMIT`                       | The number of insights the dashboard shows                                |
| `MISSIONS_DEFAULT_TIMEZONE`                     | The timezone of the missions when the client sends none                   |
| `MISSIONS_SETTLEMENT_LOOKBACK_DAYS`             | The number of days the settlement looks back                              |
| `MISSIONS_CALENDAR_MONTHS_BACK`                 | The number of months the streak calendar shows                           |
| `SCHEDULE_DEFAULT_TIMEZONE`                     | The timezone of the schedule when the client sends none                   |
| `SCHEDULE_HORIZON_DAYS`                         | The number of days the schedule looks ahead                               |
| `SCHEDULE_BUFFER_MINUTES`                       | The gap between two activities of the day                                 |
| `SCHEDULE_SETTLEMENT_LOOKBACK_DAYS`             | The number of days the settlement looks back                              |
| `SCHEDULE_EXPLANATION_LOCALE`                   | The language of the explanation, `vi` or `en`                            |
| `WEEKLY_REPORT_DEFAULT_TIMEZONE`                | The timezone of the report when the client sends none                    |
| `WEEKLY_REPORT_HISTORY_LIMIT`                   | The number of reports the history returns                                 |
| `BILLING_TRIAL_DAYS`                            | The number of days of the trial of AIVO Pro                               |
| `BILLING_DEFAULT_TIMEZONE`                      | The timezone of the billing when the client sends none                    |
| `BILLING_EVENT_HISTORY_LIMIT`                   | The number of subscription events the history returns                     |
| `DEPLOY_VERSION`                                | The commit the Worker runs, injected at deploy time                       |
| `DEPLOY_ENVIRONMENT`                            | `production` or `preview`                                                |
| `AI_GATEWAY_ID`                                 | The AI Gateway that logs, caches and rate limits the requests            |
| `AI_MAX_ATTEMPTS`                               | The largest number of model calls of one request                          |
| `AI_MODEL_<TIER>_<POSITION>`                    | Overrides the model of that position of that tier                         |

### Client variables

| Variable                        | App    | Purpose                                     |
| ------------------------------- | ------ | ------------------------------------------- |
| `NEXT_PUBLIC_AIVO_API_URL`      | Web    | The base URL of the API                     |
| `EXPO_PUBLIC_AIVO_API_URL`      | Mobile | The base URL of the API                     |
| `EXPO_PUBLIC_AIVO_REDIRECT_URI` | Mobile | The OAuth deep link, `aivo://auth/callback` |
| `EXPO_PUBLIC_APP_VARIANT`       | Mobile | The variant of the build                    |

The Google and Facebook OAuth providers still have to be configured in their
own consoles. The walkthrough is in
[docs/infra/oauth-setup.md](./docs/infra/oauth-setup.md).

---

## Database

The database is Cloudflare D1. The schema lives in `apps/api/migrations`.

```bash
pnpm --filter api db:migrate:local  # local D1
pnpm --filter api db:migrate        # remote D1
```

| Migration                  | Tables                                                                                                                                                                |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0001_aivo_auth.sql`       | `auth_user`, `auth_identity`, `auth_session`, `auth_otp_challenge`, `auth_exchange_code`, `auth_oauth_state`, `auth_rate_limit`                                       |
| `0002_aivo_onboarding.sql` | `onboarding_profile`, `initial_plan`                                                                                                                                  |
| `0003_aivo_nutrition.sql`  | `nutrition_scan`, `nutrition_scan_candidate`, `nutrition_meal`, `nutrition_meal_food`, `nutrition_meal_plan`, `nutrition_meal_plan_meal`, `nutrition_food_preference` |
| `0004_aivo_coach.sql`      | `coach_workout_session`, `coach_workout_exercise`, `coach_body_state`, `coach_recommendation`                                                                       |
| `0005_aivo_analysis.sql`   | `body_weight_measurement`                                                                                                                                             |
| `0006_aivo_missions.sql`   | `daily_mission`, `daily_progress`, `user_streak`                                                                                                                     |
| `0007_aivo_weekly_report.sql` | `weekly_report`, `weekly_report_preference`                                                                                                                         |
| `0008_aivo_schedule.sql`   | `schedule_item`, `schedule_preference`                                                                                                                               |
| `0009_aivo_ai_usage.sql`  | `ai_usage`                                                                                                                                                            |
| `0010_aivo_billing.sql`   | `subscription`, `subscription_event`, `feature_usage`                                                                                                                 |

All access goes through the repositories in `apps/api/src/db/repositories`.

---

## Scripts

Run from the root of the monorepo.

| Script             | Description                                          |
| ------------------ | ---------------------------------------------------- |
| `pnpm dev`         | Runs every app in watch mode                         |
| `pnpm build`       | Builds every app and package                         |
| `pnpm lint`        | Runs ESLint across the workspace                     |
| `pnpm check-types` | Runs the TypeScript compiler in strict mode          |
| `pnpm test`        | Runs the test suites                                 |
| `pnpm format`      | Formats the source with Prettier                     |
| `pnpm audit`       | Audits the dependencies for high severity advisories |

---

## CI/CD

Four independent pipelines, described in detail in
[docs/infra/CICD.md](./docs/infra/CICD.md).

| Workflow                | Trigger         | Purpose                                                                       |
| ----------------------- | --------------- | ----------------------------------------------------------------------------- |
| `ci.yml`                | Pull request    | The quality gate: lint, types, test, build, security, web E2E, mobile CI      |
| `preview.yml`           | Pull request    | Deploys the API and the web preview, then cleans them up                      |
| `deploy-production.yml` | Push to `main`  | Preflight, validate, migrate, deploy the API and the web app, then smoke test |
| `mobile.yml`            | Manual dispatch | Builds the mobile preview with EAS                                            |

---

## Conventions

The engineering rules live in [`.cursor/rules/`](./.cursor/rules) and the agent
instructions live in [AGENTS.md](./AGENTS.md).

| Rule                  | Topic                                         |
| --------------------- | --------------------------------------------- |
| `00-project.mdc`      | Project overview and workflow                 |
| `01-architecture.mdc` | Dependency direction and package boundaries   |
| `02-coding.mdc`       | TypeScript style and error handling           |
| `03-mobile.mdc`       | Expo and React Native conventions             |
| `05-api.mdc`          | Hono route, service and repository flow       |
| `07-security.mdc`     | Secrets, sessions, OTP, sensitive health data |
| `09-workflow.mdc`     | Implementation and verification steps         |

Before implementing a feature:

1. Read the specification under `docs/features/`.
2. Inspect the existing implementation.
3. Reuse the existing packages and patterns.
4. Do not add a dependency when an existing one solves the problem.

A feature that is implemented also carries an implementation note, in
`docs/features/<feature>-implementation.md`. The note records where the
implementation lives and every place where it deviates from the
specification, so the two never drift apart silently.

---

## License

Private repository. All rights reserved.
