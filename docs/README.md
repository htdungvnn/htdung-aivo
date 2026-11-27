# AIVO Documentation

Every document of AIVO lives here, except the root `README.md`, `AGENTS.md`
and `apps/mobile/AGENTS.md`, which tools read from their fixed place.

```text
docs/
├── README.md          this map
├── features/          one folder per feature: the specification and its implementation note
├── apps/              the guide of each application
├── agents/            the detailed instructions of the coding agents
├── infra/             environment, OAuth and CI/CD guides
├── legal/             the registry of the third-party processors
├── reviews/           dated reviews of the product and of the code
└── plans/             the implementation plans, kept as history
```

## How the documents relate

| Kind | Where | Rule |
| --- | --- | --- |
| Specification | `features/<feature>/README.md` | What the feature must do. It wins over every other document, after an explicit instruction of the owner. |
| Part of a specification | `features/<feature>/NN-<section>.md` | A long specification is split into parts; its `README.md` links every section. |
| Implementation note | `features/<feature>/implementation.md` | Where the code lives and every deviation from the specification. Updated with the code. |
| Guide | `docs/apps/`, `docs/infra/` | How to configure, run and deploy. |
| Review | `reviews/` | A snapshot of a moment. Never updated afterwards. |
| Plan | `plans/YYYY-MM-DD-<topic>.md` | The steps of a past piece of work. Paths in a plan may be out of date on purpose. |

The code is the source of truth of the implementation. When a document and the
code disagree, the implementation note is corrected, or the code is.

## Features

| Feature | Specification | Implementation | Status | Lives in |
| --- | --- | --- | --- | --- |
| Authentication | [spec](features/auth/README.md) | — | Implemented | API, Web, Mobile |
| Onboarding | [spec](features/onboarding/README.md), [requirements](features/onboarding/requirements/README.md) | [note](features/onboarding/implementation.md) | Implemented | API, Web, Mobile |
| Nutrition | [spec](features/nutrition/README.md) | [note](features/nutrition/implementation.md) | Implemented | API, Web, Mobile |
| AI Coach | [spec](features/coach-ai/README.md) | [note](features/coach-ai/implementation.md) | Implemented (Phase 1) | API, Web, Mobile |
| Analysis & Insights | [spec](features/analysis/README.md) | [note](features/analysis/implementation.md) | Implemented | API, Web, Mobile |
| Dashboard | [spec](features/dashboard/README.md) | [note](features/dashboard/implementation.md) | Implemented (MVP) | API, Web, Mobile |
| Daily Missions & Streak | [spec](features/daily-missions-streak/README.md) | [note](features/daily-missions-streak/implementation.md) | Implemented (Phase 1) | API, Web, Mobile |
| Schedule | [spec](features/schedule/README.md) | [note](features/schedule/implementation.md) | Implemented (Phase 1) | API, Web, Mobile |
| Weekly Report | [spec](features/weekly-report/README.md) | [note](features/weekly-report/implementation.md) | Implemented (Phase 1) | API, Web, Mobile |
| Subscription, trial, SePay, referral | [spec](features/subscription/README.md) | [note](features/subscription/implementation.md) | Implemented (Phase 1) | API, Web, Mobile |
| AI model routing | [spec](features/ai-routing/README.md) | [note](features/ai-routing/implementation.md) | Implemented (Phase 1) | API |
| Navigation | [spec](features/navigation/README.md) | [note](features/navigation/implementation.md) | Implemented | Web, Mobile |
| Landing page | [spec](features/landing-page/README.md) | [note](features/landing-page/implementation.md) | Implemented | Web |
| Public calorie pages | [spec](features/food-calories/README.md) | [note](features/food-calories/implementation.md) | Implemented (Phase 1) | Web |
| Legal documents | [spec](features/legal/README.md) | [note](features/legal/implementation.md) | Basic documents published | Web, Mobile |
| UI/UX | [spec](features/ui-ux/README.md) | [note](features/ui-ux/implementation.md) | Implemented | Web, Mobile |
| Dark mode & localization | [spec](features/dark-mode-localization/README.md) | — | Implemented | Web, Mobile |
| Branding | [spec](features/branding/README.md) | — | Implemented | Web, Mobile |
| API reference | [spec](features/api-reference/README.md) | — | Implemented | API |
| Push notifications | [spec](features/push-notifications/README.md) | — | Draft, waiting for decisions | — |

Authentication, dark mode & localization and branding have no implementation
note yet: their code is described in the root `README.md`, in
[docs/apps](./apps/api.md) and in [docs/agents](agents/README.md). The API
reference documents its own implementation, and push notifications are not
implemented.

### References

| Document | Content |
| --- | --- |
| [API reference](features/api-reference/README.md) | Every endpoint of the API. `scripts/ci/check-api-reference.mjs` keeps it equal to the code. |
| [API ↔ UI map](features/api-ui-map/README.md) | Which screen of which client calls which endpoint. |

## Applications

| Guide | Content |
| --- | --- |
| [API](./apps/api.md) | The layout, the commands and the configuration of the Worker. |
| [Web](./apps/web.md) | The routes, the configuration and the session cookie of the web app. |
| [Mobile](./apps/mobile.md) | The routes, the configuration and the session token of the mobile app. |

## Guides

| Guide | Content |
| --- | --- |
| [Environment](infra/environment/README.md) | The environment files, every variable, the local Worker and the troubleshooting. |
| [OAuth setup](infra/oauth-setup/README.md) | The Google and Facebook consoles, the redirect URI and the credentials. |
| [CI/CD runbook](infra/cicd/README.md) | The three pipelines, the secrets, the release, the migrations and the rollback. |
| [Third-party processors](legal/THIRD_PARTY_PROCESSORS.md) | The services that process the data of the users. |

## Agent instructions

The root [AGENTS.md](../AGENTS.md) holds the rules every task needs. The
detail of each topic is in [docs/agents](agents/README.md): rules and skills,
frontend design, Expo, MCP tools, the architecture of the apps, the workflow,
and the architecture of authentication, AI routing and subscription.

## Reviews

| Review | Content |
| --- | --- |
| [V1 product review](reviews/v1-product-review/README.md) | Product, retention, monetization, privacy, health and AI safety. |
| [Feature map, 2026-11-16](reviews/2026-11-16-feature-ui-map.md) | Every feature mapped to its logic, API, tables and screens on that day. |
| [Exercises, seed data and engine formulas, 2026-11-20](reviews/2026-11-20-exercise-seed-and-engine-formulas.md) | The exercise catalogue, the common data, the formulas of the engine and the monetization that depends on them. |

## Checking the documentation

```bash
pnpm docs:check
```

The command runs the six scripts of `scripts/ci/` that check the
documentation, plus the check of the lock files, which CI also runs:

| Script | Checks |
| --- | --- |
| `check-api-reference.mjs` | The endpoint table equals the routes the Worker serves. |
| `check-docs-language.mjs` | The prose is English. Vietnamese copy is allowed inside quotes, tables and code. |
| `check-doc-paths.mjs` | Every repository path and every relative link of the live documents exists. |
| `check-doc-migrations.mjs` | Every migration a document names exists. |
| `check-navigation-routes.mjs` | The route table of the navigation note equals `packages/navigation`. |
| `check-seed-data.mjs` | The files of the seed equal the packages they are generated from, and the seed applies to a fresh database. |
| `check-lock-files.mjs` | The repository holds the one lock file of the workspace, `pnpm-lock.yaml` at the root. |
