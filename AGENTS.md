# AIVO Agent Instructions

## 1. Project Overview

AIVO is a Vietnam-first AI fitness, nutrition, and wellness platform.

AIVO is organized as a Turborepo monorepo.

### Applications

- `apps/mobile` - Expo + React Native
- `apps/web` - Next.js
- `apps/api` - Hono + Cloudflare Workers

### Shared Packages

Shared code belongs under `packages/*`.

| Package                  | Role                                                                 |
| ------------------------ | -------------------------------------------------------------------- |
| `packages/types`         | The shared contracts of every domain.                                |
| `packages/validation`    | The shared zod schemas of every request.                             |
| `packages/analytics`     | The deterministic calculation engine. Every metric is computed here. |
| `packages/ai`            | The model registry, the feature policies and the cost routing.       |
| `packages/navigation`    | The destinations, the routes and the quick actions.                  |
| `packages/i18n`          | The locales, the dictionaries and the formatters.                     |
| `packages/theme`         | The color tokens of both themes and the geometry of the mark.         |
| `packages/units`         | The unit conversion and the formatting.                               |
| `packages/ui`            | The shared **Web** primitives. The Mobile equivalents live in `apps/mobile/src/components/`. |
| `packages/analysis-content` | The dimensions of the analysis and their view model.              |
| `packages/billing-content`  | The plans, the entitlements and the price format.                  |
| `packages/body-content`     | The history of the measurements of the body.                       |
| `packages/coach-content`     | The exercises, the geometry, the load and the recovery of the coach. |
| `packages/nutrition-content`  | The diary, the foods and the meals of the nutrition.                |
| `packages/onboarding-content`| The flow, the answers and the copy of the onboarding.              |
| `packages/settings-content`  | The preferences of the settings.                                   |

The `*-content` packages hold the domain logic of a feature and the copy that
goes with it, so the two clients and the API share one behaviour instead of
three. They never talk to the database.

There is no `packages/db`. The schema and the repositories live in
`apps/api/migrations` and `apps/api/src/db/repositories`.

### Tooling

- Package manager: `pnpm`
- Monorepo: Turborepo
- Language: TypeScript
- Backend: Hono
- Runtime: Cloudflare Workers
- Mobile: Expo + React Native
- Web: Next.js

---

# 2. Source of Truth

Feature requirements live under:

`docs/features/`

Every feature has a folder:

```text
docs/features/<feature>/
├── README.md          the specification, or its index when it is split
├── NN-<section>.md    the parts of a long specification
└── implementation.md  where the code lives and every deviation from the specification
```

When a feature is implemented, the specification and the implementation note
are updated together. The table of every feature, its status and its files is
in [`docs/README.md`](docs/README.md#features).

Before implementing any feature:

1. Identify the relevant feature specification.
2. Read the complete feature specification.
3. Read documents referenced by the specification.
4. Read relevant product and architecture documentation.
5. Inspect the existing implementation.
6. Identify affected apps and packages.
7. Identify relevant Cursor rules.
8. Select appropriate Superpowers skills.
9. Select MCP tools only when useful.
10. Create an implementation plan before making substantial changes.

Never implement a feature based only on the user's short prompt when a corresponding specification exists under `docs/features/`.

## Instruction Priority

When instructions conflict, use this priority:

1. Explicit user instruction
2. `docs/features/*`
3. Security requirements
4. Architecture requirements
5. Existing repository conventions
6. General coding conventions

Do not silently override feature requirements.

If requirements remain ambiguous after inspecting documentation and existing code:

- document reasonable assumptions in the implementation plan;
- continue when the assumption is low risk;
- ask the user only when the decision materially affects product behavior, security, data integrity, billing, destructive operations, or public API contracts.

---

# Detailed instructions

The detailed instructions live in [`docs/agents/`](docs/agents/README.md).
Read the file of the topic before working on it.

- [Rules and skills](docs/agents/rules-and-skills.md)
  - [3. Cursor Rules](docs/agents/rules-and-skills.md#3-cursor-rules)
  - [Rule Selection](docs/agents/rules-and-skills.md#rule-selection)
  - [4. Superpowers Skills](docs/agents/rules-and-skills.md#4-superpowers-skills)
  - [5. Skill Selection](docs/agents/rules-and-skills.md#5-skill-selection)
  - [New Feature With Complete Specification](docs/agents/rules-and-skills.md#new-feature-with-complete-specification)
  - [New or Unclear Feature](docs/agents/rules-and-skills.md#new-or-unclear-feature)
  - [Bug Fix](docs/agents/rules-and-skills.md#bug-fix)
  - [Large Feature](docs/agents/rules-and-skills.md#large-feature)
  - [Code Review](docs/agents/rules-and-skills.md#code-review)
  - [Branch Completion](docs/agents/rules-and-skills.md#branch-completion)
- [Frontend design](docs/agents/frontend-design.md)
  - [Frontend Design Skill](docs/agents/frontend-design.md#frontend-design-skill)
- [Expo mobile skills](docs/agents/expo-mobile.md)
  - [Expo Mobile Skill Routing](docs/agents/expo-mobile.md#expo-mobile-skill-routing)
- [MCP tools](docs/agents/mcp-tools.md)
  - [6. MCP Tools](docs/agents/mcp-tools.md#6-mcp-tools)
  - [7. Context7](docs/agents/mcp-tools.md#7-context7)
  - [8. GitHub MCP](docs/agents/mcp-tools.md#8-github-mcp)
  - [9. Cloudflare MCP](docs/agents/mcp-tools.md#9-cloudflare-mcp)
  - [10. Playwright MCP](docs/agents/mcp-tools.md#10-playwright-mcp)
- [Mobile and API architecture](docs/agents/app-architecture.md)
  - [12. Mobile Architecture](docs/agents/app-architecture.md#12-mobile-architecture)
  - [13. API Architecture](docs/agents/app-architecture.md#13-api-architecture)
- [Feature development workflow](docs/agents/workflow.md)
  - [15. Feature Development Workflow](docs/agents/workflow.md#15-feature-development-workflow)
  - [Phase 1: Discover](docs/agents/workflow.md#phase-1-discover)
  - [16. Planning](docs/agents/workflow.md#16-planning)
  - [17. Test-Driven Development](docs/agents/workflow.md#17-test-driven-development)
  - [18. Implementation](docs/agents/workflow.md#18-implementation)
  - [19. Verification](docs/agents/workflow.md#19-verification)
- [Authentication, AI routing and subscription architecture](docs/agents/domain-architecture.md)
  - [20. Authentication Architecture](docs/agents/domain-architecture.md#20-authentication-architecture)
  - [Supported Methods](docs/agents/domain-architecture.md#supported-methods)
  - [Ownership](docs/agents/domain-architecture.md#ownership)
  - [Endpoints](docs/agents/domain-architecture.md#endpoints)
  - [Hard Rules](docs/agents/domain-architecture.md#hard-rules)
  - [Configuration](docs/agents/domain-architecture.md#configuration)
  - [Error Codes](docs/agents/domain-architecture.md#error-codes)
  - [21. AI Routing Architecture](docs/agents/domain-architecture.md#21-ai-routing-architecture)
  - [Ownership](docs/agents/domain-architecture.md#ownership-1)
  - [Tiers](docs/agents/domain-architecture.md#tiers)
  - [Hard Rules](docs/agents/domain-architecture.md#hard-rules-1)
  - [The Gate](docs/agents/domain-architecture.md#the-gate)
  - [The Internal Endpoints](docs/agents/domain-architecture.md#the-internal-endpoints)
  - [Configuration](docs/agents/domain-architecture.md#configuration-1)
  - [22. Subscription Architecture](docs/agents/domain-architecture.md#22-subscription-architecture)
  - [Ownership](docs/agents/domain-architecture.md#ownership-2)
  - [Hard Rules](docs/agents/domain-architecture.md#hard-rules-2)
  - [Endpoints](docs/agents/domain-architecture.md#endpoints-1)
  - [Error Codes](docs/agents/domain-architecture.md#error-codes-1)
  - [Configuration](docs/agents/domain-architecture.md#configuration-2)

---

# 11. Architecture

Maintain this high-level dependency direction:

mobile / web
↓
API client
↓
API
↓
middleware
↓
validation
↓
service / domain
↓
repository
↓
database / external services

Never allow:

mobile → database

or:

browser → private database

Business rules should not be duplicated between:

- mobile
- web
- API

Put reusable business logic in the appropriate domain/shared package.

The database schema lives in `apps/api/migrations` and the repositories live in
`apps/api/src/db/repositories`. There is no `packages/db`.

### The deterministic engine

`packages/analytics` holds every formula of the product: the body metrics, the
nutrition metrics, the workout metrics, the movement metrics, the recovery
estimate, the trends, the insights, the missions, the streak, the schedule and
the weekly report.

Every number a user sees is calculated by that engine, in pure functions that
need no database, no network and no clock. The AI may explain a number
afterwards, but it never produces one, never completes a mission and never
changes a streak.

When a new metric is needed:

1. compute it in `packages/analytics`;
2. validate its input in `packages/validation`;
3. expose its shape in `packages/types`;
4. assemble it in an `apps/api/src/features/*` service.

Never compute a metric in a component, and never let a model compute one.

### The design system

`packages/theme` holds the color tokens, the geometry of the AIVO mark and
`packages/i18n` holds the dictionaries and the formatters. Both clients read
them, so a change of a color, of a sentence or of the logo lands in one
place.

`packages/ui` holds the shared **Web** primitives: `Button`, `Card`, `Panel`,
`EmptyState` and `ErrorState`. They render DOM elements, so the Mobile
client cannot import them: the Mobile equivalents live in
`apps/mobile/src/components/` (`panel.tsx`, `empty-state.tsx`,
`error-state.tsx`). The two sets keep the same contract; only the renderer
differs. This is a deliberate decision, not an oversight.

Every text and every field of the Mobile app renders through `AivoText` or
`AivoInput`, so the brand typeface is applied in one place. A screen never
names a typeface of its own.

The interface never shows the raw message of a failure. A screen stores a
localized sentence — built by `apiErrorMessage` of `@aivo/i18n` or by the
`useFailureMessage` hook of the Web client — and never `caught.message`.

---

# 14. Security

AIVO processes potentially sensitive user information, including fitness, nutrition, weight, progress, and wellness information.

Security must be considered part of every relevant feature.

Never:

- commit secrets;
- hardcode credentials;
- log OTP codes;
- log access tokens;
- log refresh tokens;
- expose internal errors directly;
- trust authorization decisions from the client;
- store sensitive credentials in source code.

Authentication features must consider:

- OTP expiration
- OTP attempt limits
- OTP request rate limiting
- OAuth state validation
- redirect allowlists
- session expiration
- session revocation
- token rotation when applicable
- replay protection when applicable

Authentication and authorization are separate concerns.

A valid authenticated user does not automatically have permission to access every resource.
