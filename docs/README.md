# AIVO Documentation

This folder is the documentation of AIVO. Start with the table of features: it
links every specification to its implementation note.

```text
docs/
├── README.md      this map
├── features/      the specifications and their implementation notes (source of truth)
├── infra/         environment, OAuth and CI/CD guides
├── legal/         the registry of the third-party processors
├── reviews/       dated reviews of the product and of the code
└── plans/         the implementation plans, kept as history
```

## How the documents relate

| Kind | Where | Rule |
| --- | --- | --- |
| Specification | `features/<feature>.md` | What the feature must do. It wins over every other document, after an explicit instruction of the owner. |
| Implementation note | `features/<feature>-implementation.md` | Where the code lives and every deviation from the specification. Updated with the code. |
| Guide | `infra/*.md` | How to configure, run and deploy. |
| Review | `reviews/*.md` | A snapshot of a moment. Never updated afterwards. |
| Plan | `plans/YYYY-MM-DD-<topic>.md` | The steps of a past piece of work. Paths in a plan may be out of date on purpose. |

The code is the source of truth of the implementation. When a document and the
code disagree, the implementation note is corrected, or the code is.

## Features

| Feature | Specification | Implementation note | Status | Lives in |
| --- | --- | --- | --- | --- |
| Authentication | [auth.md](features/auth.md) | — | Implemented | API, Web, Mobile |
| Onboarding | [onboarding.md](features/onboarding.md), [onboarding-requirements.md](features/onboarding-requirements.md) | [onboarding-implementation.md](features/onboarding-implementation.md) | Implemented | API, Web, Mobile |
| Nutrition | [nutrition.md](features/nutrition.md) | [nutrition-implementation.md](features/nutrition-implementation.md) | Implemented | API, Web, Mobile |
| AI Coach | [coach-ai.md](features/coach-ai.md) | [coach-ai-implementation.md](features/coach-ai-implementation.md) | Implemented (Phase 1) | API, Web, Mobile |
| Analysis & Insights | [analysis.md](features/analysis.md) | [analysis-implementation.md](features/analysis-implementation.md) | Implemented | API, Web, Mobile |
| Dashboard | [dashboard.md](features/dashboard.md) | [dashboard-implementation.md](features/dashboard-implementation.md) | Implemented (MVP) | API, Web, Mobile |
| Daily Missions & Streak | [daily-missions-streak.md](features/daily-missions-streak.md) | [daily-missions-streak-implementation.md](features/daily-missions-streak-implementation.md) | Implemented (Phase 1) | API, Web, Mobile |
| Schedule | [schedule.md](features/schedule.md) | [schedule-implementation.md](features/schedule-implementation.md) | Implemented (Phase 1) | API, Web, Mobile |
| Weekly Report | [weekly-report.md](features/weekly-report.md) | [weekly-report-implementation.md](features/weekly-report-implementation.md) | Implemented (Phase 1) | API, Web, Mobile |
| Subscription, trial, SePay, referral | [subscription.md](features/subscription.md) | [subscription-implementation.md](features/subscription-implementation.md) | Implemented (Phase 1) | API, Web, Mobile |
| AI model routing | [ai-routing.md](features/ai-routing.md) | [ai-routing-implementation.md](features/ai-routing-implementation.md) | Implemented (Phase 1) | API |
| Navigation | [navigation.md](features/navigation.md) | [navigation-implementation.md](features/navigation-implementation.md) | Implemented | Web, Mobile |
| Landing page | [landing-page.md](features/landing-page.md) | [landing-page-implementation.md](features/landing-page-implementation.md) | Implemented | Web |
| Public calorie pages | [food-calories.md](features/food-calories.md) | [food-calories-implementation.md](features/food-calories-implementation.md) | Implemented (Phase 1) | Web |
| Legal documents | [legal.md](features/legal.md) | [legal-implementation.md](features/legal-implementation.md) | Basic documents published | Web, Mobile |
| UI/UX | [ui-ux.md](features/ui-ux.md) | [ui-ux-implementation.md](features/ui-ux-implementation.md) | Implemented | Web, Mobile |
| Dark mode & localization | [dark-mode-localization.md](features/dark-mode-localization.md) | — | Implemented | Web, Mobile |
| Branding | [branding.md](features/branding.md) | — | Implemented | Web, Mobile |
| API reference | [api-reference.md](features/api-reference.md) | — | Implemented | API |
| Push notifications | [push-notifications.md](features/push-notifications.md) | — | Draft, waiting for decisions | — |

Authentication, dark mode & localization and branding have no implementation
note yet: their code is described in the root `README.md` and in `AGENTS.md`.
The API reference documents its own implementation, and push notifications are
not implemented.

### References

| Document | Content |
| --- | --- |
| [api-reference.md](features/api-reference.md) | Every endpoint of the API. `scripts/ci/check-api-reference.mjs` keeps it equal to the code. |
| [api-ui-map.md](features/api-ui-map.md) | Which screen of which client calls which endpoint. |

## Guides

| Guide | Content |
| --- | --- |
| [infra/environment.md](infra/environment.md) | The environment files, every variable, the local Worker and the troubleshooting. |
| [infra/oauth-setup.md](infra/oauth-setup.md) | The Google and Facebook consoles, the redirect URI and the credentials. |
| [infra/CICD.md](infra/CICD.md) | The three pipelines, the secrets, the release, the migrations and the rollback. |
| [legal/THIRD_PARTY_PROCESSORS.md](legal/THIRD_PARTY_PROCESSORS.md) | The services that process the data of the users. |

## Reviews

| Review | Content |
| --- | --- |
| [reviews/v1-product-review.md](reviews/v1-product-review.md) | The V1 review: product, retention, monetization, privacy, health and AI safety. |
| [reviews/2026-11-16-feature-ui-map.md](reviews/2026-11-16-feature-ui-map.md) | The map of every feature to its logic, API, tables and screens on 2026-11-16. |

## Checking the documentation

```bash
pnpm docs:check
```

The command runs the five scripts of `scripts/ci/`, which CI also runs:

| Script | Checks |
| --- | --- |
| `check-api-reference.mjs` | The endpoint table equals the routes the Worker serves. |
| `check-docs-language.mjs` | The prose is English. Vietnamese copy is allowed inside quotes, tables and code. |
| `check-doc-paths.mjs` | Every repository path and every relative link of the live documents exists. |
| `check-doc-migrations.mjs` | Every migration a document names exists. |
| `check-navigation-routes.mjs` | The route table of the navigation note equals `packages/navigation`. |
