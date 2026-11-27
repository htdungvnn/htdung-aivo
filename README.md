# AIVO

**Vietnam-first AI fitness, nutrition and wellness platform.**

AIVO turns the goal, the body and the habits of a user into one plan for
eating, training and resting, measures the progress with deterministic
formulas, and lets an AI coach explain and adjust the plan.

|            |                                                                       |
| ---------- | --------------------------------------------------------------------- |
| Clients    | Web (Next.js on vinext) · iOS and Android (Expo + React Native)       |
| API        | Hono on Cloudflare Workers · D1 · Workers AI behind AI Gateway        |
| Monorepo   | TypeScript (strict) · Turborepo · pnpm 11 · Node.js >= 24             |
| Production | API `https://api.aivo.website` · Web `https://web.aivo.website`       |

## Contents

- [Features](#features)
- [Repository layout](#repository-layout)
- [Applications](#applications)
- [Shared packages](#shared-packages)
- [Architecture rules](#architecture-rules)
- [Getting started](#getting-started)
- [Database](#database)
- [Scripts](#scripts)
- [CI/CD](#cicd)
- [Working on AIVO](#working-on-aivo)

The detailed documentation starts at [docs/README.md](docs/README.md).

---

## Features

Every feature has a specification under [`docs/features/`](docs/features).
The full table, with the implementation notes and the status of each feature,
is in [docs/README.md](docs/README.md#features).

### For the user

| Feature | What it does | Specification |
| --- | --- | --- |
| Sign-in | Google, Facebook or a 6-digit code by email. No password. | [spec](docs/features/auth/README.md) |
| Onboarding | Goal, body, activity, food and sleep in a few steps, then the first plan. | [spec](docs/features/onboarding/README.md) |
| Home | The summary of the day: targets, missions, streak and the next action. | [spec](docs/features/dashboard/README.md) |
| Plan and schedule | The day and the week of meals, workouts and rest, with the reason of each item. | [spec](docs/features/schedule/README.md) |
| Nutrition | Photo scan of a meal, a food diary, a library of Vietnamese food, meal suggestions and meal plans. | [spec](docs/features/nutrition/README.md) |
| AI Coach | Live form correction with the camera, on the device, and a coach chat after the workout. | [spec](docs/features/coach-ai/README.md) |
| Progress | Body, nutrition, workout, movement and recovery trends with insights. | [spec](docs/features/analysis/README.md) |
| Missions and streak | Daily missions, XP, levels, the streak, its calendar and sharing it. | [spec](docs/features/daily-missions-streak/README.md) |
| Weekly report | The summary of the week compared with the week before, in the app and by email. | [spec](docs/features/weekly-report/README.md) |
| Plans and trial | Free, Plus and Pro; a 7-day Pro trial after the onboarding; prepaid payment by bank transfer (SePay) on the web; invite a friend for extra days. | [spec](docs/features/subscription/README.md) |
| Settings | Body info, units, language (vi/en), dark and light theme, privacy and legal documents. | [spec](docs/features/dark-mode-localization/README.md) |

### Public web pages

| Page | Path | Specification |
| --- | --- | --- |
| Landing page | `/` | [spec](docs/features/landing-page/README.md) |
| Calories of Vietnamese food | `/calo`, `/calo/<dish>` | [spec](docs/features/food-calories/README.md) |
| Legal documents | `/legal`, `/legal/<document>` | [spec](docs/features/legal/README.md) |

### Platform

| Capability | What it does | Specification |
| --- | --- | --- |
| AI model routing | One router picks the cheapest model that fits a task, validates the answer, escalates when needed, records the cost and stops at a daily budget. | [spec](docs/features/ai-routing/README.md) |
| Navigation | Five destinations shared by both clients, deep links and quick actions. | [spec](docs/features/navigation/README.md) |
| API reference | OpenAPI 3.1 at `/openapi.json` and an interactive reference at `/docs`. | [spec](docs/features/api-reference/README.md) |

Not built yet: push notifications ([draft](docs/features/push-notifications/README.md)).

---

## Repository layout

```text
htdung-aivo/
├── apps/
│   ├── api/        Hono on Cloudflare Workers: routes, services, repositories, migrations
│   ├── web/        Next.js App Router on vinext, deployed to Cloudflare Workers
│   └── mobile/     Expo Router app for iOS and Android
├── packages/       shared code (see Shared packages)
├── docs/           every document: features, app guides, agent instructions,
│                   infra guides, reviews and plans (see docs/README.md)
├── scripts/ci/     the documentation checks run by CI
├── .github/        the workflows of CI/CD
├── .agent/rules/   the engineering rules of the coding agents
├── AGENTS.md       the instructions of the coding agents
└── turbo.json      the task graph
```

---

## Applications

### `apps/api`

The only authority for business rules, authentication, authorization and paid
access. A request goes `route → middleware → validation → service →
repository`.

| Prefix | Feature |
| --- | --- |
| `/auth` | Email OTP, Google and Facebook OAuth, sessions |
| `/onboarding` | The onboarding state, its answers and its completion |
| `/nutrition` | Scans, diary, foods, recommendations, meal plans |
| `/coach` | Workout sessions, body state, recommendations, coach chat |
| `/body` | Weight measurements |
| `/profile` | Preferences and body info |
| `/analysis` | Metrics, trends and insights |
| `/dashboard` | The summary of the day |
| `/missions` | Missions, XP and streak |
| `/schedule` | The day, the week and their changes |
| `/reports` | Weekly reports and their preferences |
| `/billing` | Plans, subscription, usage, trial, checkout, SePay webhook, referral |
| `/internal/ai` | The operator switch of the AI, behind `AI_ADMIN_TOKEN` |

Every endpoint is listed in the [API reference](docs/features/api-reference/README.md).
The Worker also serves `/health`, and `/openapi.json` and `/docs` behind the
password `DOCS_PASSWORD`. The guide of
the app is [docs/apps/api.md](docs/apps/api.md).

```bash
pnpm --filter api dev                # local Worker on :8787
pnpm --filter api db:migrate:local   # apply the migrations to the local D1
pnpm --filter api cf-typegen         # refresh the binding types
```

### `apps/web`

```text
app/
├── page.tsx        landing page
├── calo/           public calorie pages
├── legal/          public legal documents
├── login/ verify/  sign-in
├── onboarding/     onboarding flow
├── (app)/          signed-in area: home, plan, coach, meals, progress, profile
├── sitemap.ts
└── robots.ts
```

The session travels in an `HttpOnly` cookie. The features live in
`src/features/<feature>/`. The guide of the app is
[docs/apps/web.md](docs/apps/web.md).

```bash
pnpm --filter web dev
pnpm --filter web test:e2e   # Playwright, against a production build
```

### `apps/mobile`

```text
src/app/
├── (auth)/         sign-in
├── (onboarding)/   onboarding flow
├── (tabs)/         home, plan, coach, meals, profile
└── auth/           OAuth deep-link callback (aivo://auth/callback)
```

The session token lives in `expo-secure-store`
(`WHEN_UNLOCKED_THIS_DEVICE_ONLY`). The app sells nothing: an upgrade happens
on the web. The features live in `src/features/<feature>/`. The guide of the
app is [docs/apps/mobile.md](docs/apps/mobile.md).

```bash
pnpm --filter mobile start
```

---

## Shared packages

| Package | Role |
| --- | --- |
| `@aivo/types` | The contracts shared by the API and the clients |
| `@aivo/validation` | The Zod schemas of every request |
| `@aivo/analytics` | The deterministic engine: every metric, mission, streak, schedule and report |
| `@aivo/ai` | The model registry, the feature policies and the cost routing |
| `@aivo/navigation` | The destinations, the routes, the quick actions and the public links |
| `@aivo/i18n` | The Vietnamese and English dictionaries and the formatters |
| `@aivo/theme` | The color tokens of both themes and the geometry of the logo |
| `@aivo/units` | Metric and imperial conversion and formatting |
| `@aivo/ui` | The shared Web components (Mobile has its own in `apps/mobile/src/components`) |
| `@aivo/analysis-content` | The dimensions of the analysis and their view model |
| `@aivo/billing-content` | The plans, the entitlements and the price format |
| `@aivo/body-content` | The history of the body measurements |
| `@aivo/coach-content` | The exercises, their geometry, the load and the recovery |
| `@aivo/nutrition-content` | The food library, the meals, the diary and the calorie pages |
| `@aivo/onboarding-content` | The flow, the answers and the copy of the onboarding |
| `@aivo/settings-content` | The preferences of the settings |
| `@aivo/seed` | The seed of the database: the rows the product reads but never writes |
| `@aivo/eslint-config` | The shared ESLint configuration |
| `@aivo/typescript-config` | The shared `tsconfig` bases |

A package never imports from an application and never talks to the database.

---

## Architecture rules

```text
web / mobile  ──►  API  ──►  service  ──►  repository  ──►  D1
                    │
                    └──►  AI router  ──►  Workers AI (through AI Gateway)
```

- The clients render. The API decides, and it re-checks the plan of the user on
  every guarded request.
- Every number the user sees is computed by `@aivo/analytics` or a
  `*-content` package. The AI explains a number; it never produces one.
- A feature never names a model: it names a task, and the router picks the
  model, the fallback and the budget.
- Health, body and nutrition data are sensitive. No secret lives in the code,
  internal errors never reach a client, and a screen never shows a raw error.

The complete rules are in [AGENTS.md](AGENTS.md).

---

## Getting started

```bash
pnpm install

cp .env.example .env.local
cp apps/api/.dev.vars.example apps/api/.dev.vars
cp apps/web/.env.example apps/web/.env.local
cp apps/mobile/.env.example apps/mobile/.env.local

pnpm dev
```

The clients can talk to the deployed API, so a local Worker is optional for UI
work. Every variable, the local Worker and the troubleshooting are in
[docs/infra/environment](docs/infra/environment/README.md). The Google and
Facebook consoles are set up with
[docs/infra/oauth-setup](docs/infra/oauth-setup/README.md).

Before a pull request:

```bash
pnpm lint
pnpm check-types
pnpm test
pnpm build
pnpm docs:check
```

---

## Database

Cloudflare D1. The schema is `apps/api/migrations`, and every query goes
through `apps/api/src/db/repositories`.

| Migration | Change |
| --- | --- |
| `0001_aivo_auth.sql` | Users, identities, sessions, OTP challenges, exchange codes, OAuth state, rate limits |
| `0002_aivo_onboarding.sql` | `onboarding_profile`, `initial_plan` |
| `0003_aivo_nutrition.sql` | Scans, meals and their foods, meal plans, food preferences |
| `0004_aivo_coach.sql` | Workout sessions and exercises, body state, recommendations |
| `0005_aivo_analysis.sql` | `body_weight_measurement` |
| `0006_aivo_missions.sql` | `daily_mission`, `daily_progress`, `user_streak` |
| `0007_aivo_weekly_report.sql` | `weekly_report`, `weekly_report_preference` |
| `0008_aivo_schedule.sql` | `schedule_item`, `schedule_preference` |
| `0009_aivo_ai_usage.sql` | `ai_usage` |
| `0010_aivo_billing.sql` | `subscription`, `subscription_event`, `feature_usage` |
| `0011_aivo_coach_chat.sql` | `coach_conversation`, `coach_chat_message` |
| `0012_aivo_index_cleanup.sql` | Drops redundant indexes, adds one for recommendations |
| `0013_aivo_food_estimate.sql` | `nutrition_food_estimate` |
| `0014_aivo_ai_meal.sql` | `nutrition_ai_meal` |
| `0015_aivo_ai_control.sql` | `ai_control` |
| `0016_aivo_billing_payments.sql` | `billing_order`, `trial_claim`, the provider of an event |
| `0017_aivo_schedule_explanation.sql` | Rebuilds `schedule_item` with an explanation |
| `0018_aivo_referral.sql` | `referral_code`, `referral` |

```bash
pnpm --filter api db:migrate:local   # local D1
pnpm --filter api db:migrate         # remote D1
pnpm --filter api db:seed:local      # apply the migrations and the seed to the local D1
pnpm --filter api db:seed            # apply the seed to the remote D1
```

The **seed** of AIVO is the data the product reads but never writes: the
observed prices of the curated library, the templates of the programs, the
guides of the exercises and the state of the switch of the AI. It lives in
`packages/seed`, its SQL files are in `packages/seed/sql` and they hold rows
only: the tables they write are created by the migrations above.

The files are generated, never written by hand:

```bash
node scripts/generate-seed-data.mjs   # regenerate the files of the seed
```

The CI check `scripts/ci/check-seed-data.mjs` re-runs the generator and
compares the files, and the `Database` job of `ci.yml` applies the
migrations and the seed to a local D1 database, so a seed that does not
apply never reaches a release.

---

## Scripts

| Script | Does |
| --- | --- |
| `pnpm dev` | Runs every app |
| `pnpm build` | Builds every app and package |
| `pnpm lint` | ESLint, no warning allowed |
| `pnpm check-types` | TypeScript in strict mode |
| `pnpm test` | Vitest in every workspace |
| `pnpm format` | Prettier |
| `pnpm audit` | Fails on a high severity advisory |
| `pnpm docs:check` | The documentation checks of `scripts/ci/` |
| `node scripts/generate-seed-data.mjs` | Regenerates the SQL files of the seed of AIVO |

---

## CI/CD

| Workflow | Trigger | Does |
| --- | --- | --- |
| `ci.yml` | Pull request | Lint, types, tests, build, security, docs checks, database build, web E2E, mobile CI |
| `deploy-production.yml` | Push to `main` | Validates, migrates D1, applies the seed, deploys the API and the web, then smoke tests |
| `mobile.yml` | Manual | Builds the mobile app with EAS |

The runbook, the secrets and the rollback are in
[docs/infra/cicd](docs/infra/cicd/README.md).

---

## Working on AIVO

- `main` is always deployable. Work happens on a `feature/<task>` branch and
  reaches `main` through a pull request.
- Read the specification of the feature first. Product behavior comes from
  `docs/features/`, not from a short prompt.
- Code, tests and documentation change together. A feature carries an
  implementation note that records where it lives and how it deviates from
  its specification.
- The rules of the coding agents are [AGENTS.md](AGENTS.md) and
  [`.agent/rules/`](.agent/rules).

## License

Private repository. All rights reserved.
