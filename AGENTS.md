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

Every specification pairs with an implementation note named
`docs/features/<feature>-implementation.md`. The note records where the
implementation lives and every deviation from the specification. When a
feature is implemented, both files are updated together.

| Specification               | Status                    |
| --------------------------- | ------------------------- |
| `auth.md`                   | Implemented               |
| `onboarding.md`             | Implemented               |
| `nutrion.md`                | Implemented               |
| `landing-page.md`           | Implemented               |
| `api-reference.md`          | Implemented               |
| `navigation.md`             | Implemented               |
| `dashboard.md`              | Implemented (MVP)         |
| `analysis.md`               | Implemented               |
| `daily-missions-streak.md`  | Implemented (Phase 1)     |
| `schedule.md`               | Implemented (Phase 1)     |
| `weekly-report.md`          | Implemented (Phase 1)     |
| `dark-mode-localization.md` | Implemented               |
| `branding.md`               | Implemented               |
| `coach-ai.md`               | Implemented (Phase 1)     |
| `ai-routing.md`             | Implemented (Phase 1)     |
| `subscription.md`           | Implemented (Phase 1)     |
| `ui-ux.md`                  | Implemented (0 open gaps) |
| `legal.md`                  | Required before production launch |
| `push-notifications.md`     | Draft, waiting for decisions |
| `api-ui-map.md`             | Reference map of the API and the clients |
| `food-calories.md`          | Implemented (Phase 1)     |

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

# 3. Cursor Rules

Engineering rules are stored under:

`.cursor/rules/`

Important rules include:

- `00-project.mdc`
- `01-architecture.mdc`
- `02-coding.mdc`
- `03-mobile.mdc`
- `05-api.mdc`
- `07-security.mdc`
- `09-workflow.mdc`

Always follow applicable rules.

## Rule Selection

For general development:

- Apply project rules.
- Apply architecture rules.
- Apply coding rules.
- Apply security rules.
- Apply workflow rules.

When modifying:

`apps/mobile/**`

also follow:

`03-mobile.mdc`

When modifying:

`apps/api/**`

also follow:

`05-api.mdc`

When a change affects authentication, authorization, OAuth, OTP, personal information, health information, secrets, sessions, or tokens:

always apply:

`07-security.mdc`

Rules define engineering constraints.

Feature specifications define product behavior.

Do not duplicate large feature requirements inside Cursor rules.

---

# 4. Superpowers Skills

Superpowers skills are available under:

`.cursor/skills/superpowers/`

Available workflows may include:

- `brainstorming`
- `writing-plans`
- `executing-plans`
- `test-driven-development`
- `systematic-debugging`
- `verification-before-completion`
- `requesting-code-review`
- `receiving-code-review`
- `dispatching-parallel-agents`
- `subagent-driven-development`
- `finishing-a-development-branch`
- `using-git-worktrees`
- `diagnosing-superpowers`
- `writing-skills`

Select skills according to the task.

Do not invoke every skill automatically.

Use the smallest set of skills needed to complete the task correctly.

---

# 5. Skill Selection

## New Feature With Complete Specification

When a complete specification already exists under `docs/features/`, use:

1. `writing-plans`
2. `test-driven-development`
3. `executing-plans`
4. `verification-before-completion`
5. `requesting-code-review` for substantial changes

Do not repeat product discovery unnecessarily.

---

## Frontend Design Skill

The project-level `frontend-design` skill is located at:

`.cursor/skills/frontend-design/SKILL.md`

Use this skill when a task involves designing, creating, or significantly changing user-facing UI in:

- `apps/mobile`
- `apps/web`
- shared UI components under `packages/ui`
- visual design systems
- responsive layouts
- interaction states
- accessibility-sensitive interfaces

The agent must automatically select `frontend-design` when the task includes:

- creating a new screen or page;
- creating a new user flow;
- designing UI from a feature specification;
- redesigning an existing interface;
- implementing a supplied screenshot, mockup, or visual reference;
- choosing typography, color, spacing, hierarchy, or layout;
- creating or extending the AIVO design system;
- making an existing interface less generic or template-like;
- implementing responsive behavior;
- building loading, empty, error, success, disabled, or validation states;
- adding visually significant motion or interaction feedback.

Typical AIVO features requiring this skill include:

- authentication;
- onboarding;
- home dashboard;
- AI Coach;
- nutrition tracking;
- workout tracking;
- body progress;
- profile and settings;
- subscription or upgrade screens;
- landing pages.

Do not use `frontend-design` for:

- backend-only changes;
- API-only changes;
- database-only changes;
- infrastructure or CI/CD;
- non-visual refactoring;
- pure bug fixes with no visual impact;
- tests that do not require UI design decisions.

### UI Source of Truth

Before designing or implementing UI:

1. Read the relevant feature specification under `docs/features/`.
2. Read existing product and architecture documentation.
3. Inspect the current Web and Mobile implementation.
4. Inspect existing design tokens and reusable components.
5. Identify whether approved mockups or visual references exist.
6. Identify all required states and responsive behavior.
7. Use existing AIVO visual conventions when they are intentional and consistent.
8. Use `frontend-design` to make new visual decisions when the existing system does not define them.

Use this priority for UI decisions:

1. Explicit user instruction
2. Approved mockup, screenshot, or design reference
3. Relevant `docs/features/*` specification
4. Existing AIVO design system and tokens
5. Existing reusable UI conventions
6. `frontend-design` guidance

Do not silently replace an approved design with a different aesthetic direction.

### UI Development Workflow

For a new UI feature with incomplete visual direction:

`brainstorming`
→ `frontend-design`
→ `writing-plans`
→ `test-driven-development`
→ `executing-plans`
→ `verification-before-completion`

For a UI feature with an approved design:

read specification and design
→ inspect existing UI system
→ `writing-plans`
→ `test-driven-development`
→ `executing-plans`
→ `verification-before-completion`

For a UI redesign:

inspect current behavior
→ identify usability and visual problems
→ `frontend-design`
→ define the approved direction
→ `writing-plans`
→ implement incrementally
→ verify
→ compare before and after

Do not run `brainstorming` when the feature specification and approved design already define the required behavior and visual direction.

### Frontend Design Deliverables

Before implementation, define the relevant design decisions:

- primary user goal;
- information hierarchy;
- layout structure;
- component boundaries;
- typography;
- color usage;
- spacing;
- visual emphasis;
- input and interaction behavior;
- navigation behavior;
- responsive behavior;
- accessibility behavior;
- loading state;
- empty state;
- validation state;
- error state;
- success state;
- disabled state.

When no visual direction exists, propose one clear design direction.

Avoid producing many generic alternatives unless the user explicitly asks for options.

The selected design direction must fit AIVO as a mobile-first, Vietnam-first AI fitness, nutrition, and wellness product.

### Shared Design System

Before creating new UI primitives, inspect:

- existing components;
- design tokens;
- typography tokens;
- color tokens;
- spacing tokens;
- border-radius tokens;
- elevation and shadow conventions;
- form components;
- button variants;
- feedback and status components.

Prefer reusable design-system components over page-specific duplication.

Do not introduce a shared component merely because two elements look vaguely similar.

Create or extend a shared component when:

- behavior is repeated;
- visual rules are consistent;
- accessibility requirements are reusable;
- the component has a stable responsibility.

Shared components must remain configurable without embedding feature-specific business logic.

### Mobile UI

For changes under `apps/mobile`, combine:

- `frontend-design`
- the Mobile Cursor rule
- the Expo/React Native implementation conventions

Mobile interfaces must account for:

- iOS and Android;
- safe areas;
- keyboard behavior;
- touch-target sizing;
- screen-size variation;
- loading and network failures;
- accessibility labels;
- screen-reader behavior;
- reduced-motion preferences where applicable;
- secure handling of authentication information.

Keep screens thin.

Move reusable behavior into hooks, services, API clients, state modules, or shared components.

Prefer Expo-supported APIs unless the repository documents a reason to use custom native code.

### Web UI

For changes under `apps/web`, combine:

- `frontend-design`
- the Web and architecture rules
- existing Next.js conventions

Web interfaces must account for:

- responsive layouts;
- keyboard navigation;
- focus visibility;
- semantic HTML;
- loading behavior;
- server and client rendering boundaries;
- unauthorized access;
- error boundaries where appropriate;
- desktop and mobile-sized browser viewports.

Use Playwright for critical browser flows and acceptance criteria.

Use Chrome DevTools when investigating:

- browser console errors;
- failed network requests;
- runtime rendering problems;
- layout instability;
- responsiveness;
- performance bottlenecks.

### Accessibility

Accessibility is part of UI completion, not optional follow-up work.

Relevant interfaces must consider:

- semantic elements;
- accessible labels;
- keyboard navigation;
- visible focus states;
- sufficient color contrast;
- readable text sizing;
- appropriate touch targets;
- errors not communicated by color alone;
- form field descriptions;
- screen-reader announcements for important state changes;
- reduced-motion preferences where applicable.

Do not sacrifice usability or readability for visual novelty.

### Authentication UI

For authentication-related UI, also apply security requirements.

Authentication UI must:

- show only supported methods;
- avoid exposing OAuth or session secrets;
- avoid logging OTP values;
- prevent duplicate submissions;
- clearly distinguish loading, error, and success states;
- validate email format;
- support OTP paste;
- support resend cooldown;
- handle expired and invalid OTP states;
- avoid revealing whether an account already exists;
- preserve safe redirect behavior.

For AIVO authentication, display only:

- Google;
- Facebook;
- Email OTP.

Do not add:

- password login;
- password reset;
- Apple login;
- phone OTP;

unless a later approved feature specification explicitly changes authentication scope.

### UI Verification

Before claiming UI work is complete:

1. Run relevant lint checks.
2. Run relevant type checks.
3. Run component and integration tests.
4. Verify every acceptance criterion.
5. Verify loading, empty, validation, error, success, and disabled states.
6. Verify keyboard and focus behavior on Web.
7. Verify relevant responsive breakpoints on Web.
8. Verify relevant iOS and Android behavior for Mobile.
9. Verify that no secret or sensitive information is rendered or logged.
10. Review the final visual result.
11. Review the complete diff.
12. Remove temporary styles, debug code, and unused components.

For Web, use:

- Playwright for user-flow verification;
- Chrome DevTools for console, network, rendering, and performance investigation.

Do not claim the UI matches a design reference unless it was actually compared against that reference.

Do not claim responsive or cross-platform behavior was verified unless it was actually tested.

### Skill Routing Summary

Use the smallest relevant skill set:

- New UI without an approved design:
  `brainstorming` → `frontend-design` → `writing-plans`

- UI with an approved design:
  `writing-plans` → implementation → verification

- UI bug:
  `systematic-debugging` → regression test → fix → verification

- Web browser flow:
  add Playwright

- Web console, network, or performance problem:
  add Chrome DevTools

- Authentication or sensitive health-data UI:
  add security review requirements

- Before completion:
  `verification-before-completion`

Do not invoke `frontend-design` for tasks with no meaningful visual or user-experience impact.

---

## Expo Mobile Skill Routing

These instructions apply to all tasks involving:

- `apps/mobile/**`
- Expo
- React Native
- iOS or Android
- Mobile UI/UX
- Mobile navigation
- Native device capabilities
- EAS Build, Update, Submit, or deployment

### Mandatory Skill Selection

Before designing, planning, implementing, reviewing, debugging, or modifying the AIVO mobile application:

1. Inspect the available Expo skills under `.cursor/skills/`.
2. Read the `SKILL.md` file of the most relevant Expo skill.
3. Select only the skill or small combination of skills required for the task.
4. Follow the selected skill instructions before changing code.
5. Do not load every Expo skill by default.
6. Do not use generic React Native assumptions when an applicable Expo skill exists.
7. If several skills are relevant, start with the primary skill and add supporting skills only when necessary.

### Expo Skill Routing

| Task                                                                | Primary Skill            | Supporting Skill           |
| ------------------------------------------------------------------- | ------------------------ | -------------------------- |
| Understand an Expo project or choose an Expo approach               | `expo-overview`          | Relevant feature skill     |
| Routes, tabs, stacks, layouts, deep links, protected routes         | `expo-router`            | `expo-overview`            |
| Design or implement a mobile screen/user flow                       | `expo-ui`                | `expo-design-system`       |
| Native-looking iOS/Android interfaces                               | `expo-native-ui`         | `expo-ui`                  |
| Colors, typography, spacing, tokens, dark mode, reusable components | `expo-design-system`     | `expo-ui`                  |
| Animation, gestures, transitions, haptics                           | `expo-animation`         | `expo-ui`                  |
| API requests, server state, caching, synchronization, offline data  | `expo-data-fetching`     | `expo-overview`            |
| Custom native module                                                | `expo-module`            | `expo-dev-client`          |
| Native capability requiring a development build                     | `expo-dev-client`        | Relevant feature skill     |
| Expo SDK upgrade or dependency compatibility                        | `expo-upgrade`           | `expo-overview`            |
| EAS Build / App Store / Google Play release                         | `eas-app-stores`         | `expo-overview`            |
| EAS Update / OTA updates                                            | `eas-update`             | `expo-overview`            |
| Mobile CI/CD                                                        | `eas-workflows`          | `eas-app-stores`           |
| Expo / React Native debugging                                       | Most relevant Expo skill | `systematic-debugging`     |
| Large mobile feature                                                | Most relevant Expo skill | Superpowers planning + TDD |

Always use the actual available skill names under `.cursor/skills/`.

If a listed skill is unavailable, choose the closest installed Expo skill instead of inventing a skill.

### AIVO Mobile Design Workflow

For every AIVO mobile UI/UX task:

1. Read the relevant feature specification from `docs/features/`.
2. Inspect the existing implementation in `apps/mobile/`.
3. Identify the user goal and primary action.
4. Select the most relevant Expo skill.
5. Use `frontend-design` as a supporting skill for visual direction when appropriate.
6. Treat Expo skills as the authority for React Native and mobile implementation.
7. Reuse the existing AIVO design system and shared components.
8. Implement the smallest complete vertical flow.
9. Verify the UI on both iOS and Android when possible.
10. Verify loading, empty, error, offline, permission-denied, and success states.

Default skill routing for a new AIVO mobile screen:

```text
Feature specification
        ↓
appropriate Expo Skill
        ↓
expo-ui
        ↓
expo-design-system
        ↓
expo-router (if navigation changes)
        ↓
expo-animation (only if motion benefits UX)
        ↓
frontend-design (visual refinement)
```

### Skill Responsibilities

#### Expo Skills

Expo skills are the primary authority for:

- Expo architecture
- React Native implementation
- Expo Router
- Native platform behavior
- Mobile components
- Safe areas
- Keyboard behavior
- Gestures
- Animations
- Native permissions
- Development builds
- Expo SDK compatibility
- EAS Build
- EAS Update
- Mobile deployment

#### `frontend-design`

Use `frontend-design` for:

- Visual hierarchy
- Screen composition
- Modern UI direction
- Color usage
- Typography refinement
- Component appearance
- Interaction design
- UX consistency

Do not let `frontend-design` introduce web-only concepts into `apps/mobile`, including:

- HTML
- DOM APIs
- browser-specific APIs
- CSS-only solutions
- hover-dependent interactions
- web layout assumptions

Expo skills take precedence when `frontend-design` recommendations conflict with React Native or Expo conventions.

#### Superpowers

Use Superpowers for engineering workflow:

- Brainstorming
- Requirements analysis
- Implementation planning
- Test-driven development
- Systematic debugging
- Verification before completion

Responsibility hierarchy:

```text
Superpowers
    → HOW the task should be approached

Expo Skills
    → HOW the mobile feature should be implemented

frontend-design
    → HOW the experience should look and feel

AIVO feature specification
    → WHAT the feature must accomplish
```

### AIVO Mobile Design Requirements

All new AIVO mobile UI should follow the AIVO product direction:

- Modern wellness and fitness experience
- Dark-first design
- Green gradient used intentionally
- High readability
- Accessible contrast
- Clear visual hierarchy
- Minimum `44 × 44` point touch targets
- Safe-area support
- Keyboard-aware forms
- Responsive layouts for common phone sizes
- Appropriate iOS and Android behavior
- Smooth but restrained animations
- Fast access to primary actions
- Consistent spacing and typography
- Reuse shared components
- Reuse AIVO design tokens

Do not hardcode:

- colors
- typography
- spacing
- border radius
- shadows

when corresponding AIVO design tokens already exist.

### AIVO Architecture Constraints

When implementing mobile features:

- Keep mobile application code inside `apps/mobile`.
- Preserve the existing Expo Router architecture.
- Reuse shared workspace packages when appropriate.
- Prefer Expo SDK capabilities before introducing additional dependencies.
- Prefer Expo-compatible React Native packages.
- Do not introduce browser-only libraries into the mobile app.
- Avoid unnecessary native dependencies.

For AI Coach and workout functionality:

```text
Camera / Sensors
       ↓
On-device detection
       ↓
Pose / Action calculation
       ↓
Realtime correction
       ↓
Text-to-Speech feedback
       ↓
Workout session result
       ↓
Structured/raw session data
       ↓
AIVO API
       ↓
AI analysis
```

Rules:

- Keep real-time workout detection on-device.
- Do not depend on server round-trips for real-time pose correction.
- Prefer deterministic calculations for immediate exercise feedback.
- Use text-to-speech for appropriate real-time guidance.
- Send structured workout results or required raw session data to the server for long-term analysis.
- Do not upload continuous camera footage unless explicitly required and privacy requirements are satisfied.

### Mobile UI States

Every new screen must consider relevant states:

- Initial loading
- Refreshing
- Empty data
- Partial data
- API failure
- Offline
- Permission not determined
- Permission denied
- Authentication expiration
- Validation errors
- Successful completion
- Background → foreground transition

Do not implement only the ideal success state.

### Verification

Before considering an AIVO mobile task complete:

1. Confirm that the appropriate Expo skill was selected.
2. Run the relevant type-check.
3. Run linting.
4. Run available tests for the affected workspace.
5. Start the Expo app when runtime verification is possible.
6. Verify the affected flow on iOS.
7. Verify Android-specific behavior when possible.
8. Check small-screen layouts.
9. Check safe-area behavior.
10. Check keyboard behavior when forms are involved.
11. Check dark theme and accessibility contrast.
12. Check loading, error, empty, and offline states.
13. Confirm no web-only APIs were introduced.

### Completion Report

For mobile tasks, include:

```text
Expo skills used:
- <skill-name>: <reason>

Supporting skills used:
- <skill-name>: <reason>

Verification:
- Type-check: passed | failed | not run
- Lint: passed | failed | not run
- Tests: passed | failed | not run
- iOS: verified | not verified
- Android: verified | not verified
```

### Expo MCP Routing

For tasks involving `apps/mobile/**`:

- Use the appropriate Expo Skill first for implementation guidance.
- Use Expo MCP when current Expo documentation, Expo tooling, runtime inspection, simulator interaction, or Expo-specific debugging is required.
- Use Context7 for third-party library documentation that is not covered by Expo.
- Prefer Expo MCP over generic web search for Expo-specific implementation details.
- Do not call Expo MCP when the local Expo Skill and existing project code already provide sufficient information.

Routing:

````text
AIVO Mobile Task
        ↓
Relevant Expo Skill
        ↓
Need current Expo knowledge/tooling?
        │
        ├── Yes → Expo MCP
        │
        └── No → Continue
        ↓
Third-party library?
        │
        └── Yes → Context7
        ↓
Implement
        ↓
Verify

## New or Unclear Feature

When requirements are incomplete or significant design decisions remain:

1. `brainstorming`
2. clarify or create the feature specification
3. `writing-plans`
4. `test-driven-development`
5. `executing-plans`
6. `verification-before-completion`
7. `requesting-code-review` when appropriate

Do not use brainstorming to override an already approved specification.

---

## Bug Fix

Use:

1. `systematic-debugging`
2. reproduce the issue
3. identify the root cause
4. create a regression test
5. implement the smallest correct fix
6. `verification-before-completion`

Do not apply speculative fixes before identifying a supported root cause.

---

## Large Feature

For a feature that contains genuinely independent workstreams, consider:

- `dispatching-parallel-agents`
- `subagent-driven-development`

Good candidates include independent:

- mobile implementation
- web implementation
- API implementation
- test implementation
- documentation work

Do not parallelize tasks that:

- modify the same files;
- depend on an unfinished API contract;
- depend on an unfinished database schema;
- require sequential architecture decisions.

---

## Code Review

After substantial implementation:

use:

`requesting-code-review`

When processing feedback:

use:

`receiving-code-review`

Review feedback must be technically validated before being applied.

---

## Branch Completion

Use:

`finishing-a-development-branch`

only after:

- implementation is complete;
- tests pass;
- typecheck passes;
- lint passes;
- build passes when applicable;
- acceptance criteria have been verified.

Do not push, merge, or publish unless explicitly requested.

---

# 6. MCP Tools

MCP configuration is stored in:

`.cursor/mcp.json`

Core AIVO MCPs:

- Context7
- GitHub
- Cloudflare
- Playwright

MCP selection must be contextual.

Do not call every MCP for every request.

---

# 7. Context7

Use Context7 when current or version-specific library documentation is required.

Typical AIVO technologies include:

- Expo
- React Native
- Next.js
- Hono
- Cloudflare Workers
- TypeScript
- Zod
- testing libraries
- authentication libraries

Use Context7 when:

- introducing a dependency;
- upgrading a dependency;
- using an unfamiliar API;
- behavior is version sensitive;
- repository code does not establish the correct pattern;
- official/current library behavior must be confirmed.

Workflow:

1. Identify the exact library.
2. Determine the relevant version when possible.
3. Retrieve only relevant documentation.
4. Compare documentation with existing repository conventions.
5. Implement using the repository architecture unless incompatible with current documentation.

Do not use Context7 to determine AIVO business requirements.

Business requirements come from `docs/features/`.

---

# 8. GitHub MCP

Use GitHub MCP when working with:

- Issues
- Pull Requests
- repository discussions
- branches
- CI workflows
- GitHub Actions
- review feedback
- repository metadata

Example:

GitHub Issue
→ inspect issue
→ locate feature specification
→ inspect repository
→ create plan
→ implement
→ verify

Reading GitHub context is allowed when required.

Do not automatically:

- create an issue;
- create a PR;
- merge a PR;
- push a branch;
- publish a release;
- comment on behalf of the user.

These actions require explicit user intent.

---

# 9. Cloudflare MCP

Use Cloudflare MCP when the task involves:

- Workers
- D1
- R2
- KV
- Queues
- Durable Objects
- bindings
- environment configuration
- Worker logs
- Cloudflare infrastructure
- Cloudflare deployment
- Cloudflare APIs

Before changing Cloudflare resources:

1. inspect existing configuration;
2. identify the correct project;
3. identify the correct environment;
4. confirm dependencies;
5. use least-privilege access;
6. avoid production changes unless explicitly requested.

Never expose:

- Cloudflare API tokens;
- secrets;
- credentials;
- production session tokens.

Do not deploy or modify production infrastructure unless explicitly requested.

---

# 10. Playwright MCP

Use Playwright for browser-based verification.

Typical scenarios:

- authentication
- email OTP flow
- OAuth redirect
- onboarding
- forms
- navigation
- authorization
- protected routes
- responsive layouts
- error states
- browser regression testing

Verify applicable states:

- initial
- loading
- success
- invalid input
- backend failure
- unauthorized
- forbidden
- empty state
- redirect behavior

When appropriate, verify both desktop and mobile-sized browser viewports.

Do not use Playwright as a replacement for native Expo/React Native testing.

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

# 12. Mobile Architecture

For:

`apps/mobile/**`

use Expo and React Native conventions already established in the repository.

Prefer:

screen
→ component
→ hook
→ API client
→ API

Keep screens thin.

Avoid putting significant business logic directly inside React components.

Always consider:

- loading state
- error state
- empty state
- offline/network failure
- keyboard behavior
- safe areas
- Android behavior
- iOS behavior

Prefer Expo-supported APIs unless there is a documented reason to use native code.

---

# 13. API Architecture

For:

`apps/api/**`

prefer:

route
→ middleware
→ validation
→ service
→ repository

Routes should remain thin.

Routes should primarily handle:

- request extraction
- validation
- authentication context
- service invocation
- response mapping

Complex business logic belongs in services/domain modules.

Database access belongs in repositories or equivalent data-access modules.

Validate all external input.

Never trust client-provided:

- user IDs
- roles
- ownership
- permissions
- subscription state

Server-side authorization is mandatory.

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

---

# 15. Feature Development Workflow

When asked to implement:

`docs/features/<feature>.md`

follow this process.

## Phase 1: Discover

Read the complete feature specification.

Extract:

- objective
- actors
- user flow
- functional requirements
- acceptance criteria
- API requirements
- data requirements
- security requirements
- UI states
- failure states
- out-of-scope items

Then inspect:

- existing implementation
- related tests
- related shared packages
- API contracts
- database/schema
- relevant configuration

Check the current Git state before substantial changes.

Identify the smallest affected system boundary.

---

# 16. Planning

Use:

`writing-plans`

for substantial features.

The plan should identify:

- apps affected
- packages affected
- files expected to change
- new files expected
- API changes
- database changes
- migrations
- authentication effects
- authorization effects
- security effects
- testing strategy
- MCP tools required
- verification commands
- compatibility risks

Plans should consist of small, verifiable implementation steps.

For substantial features, store implementation plans under:

`docs/plans/`

Suggested format:

`docs/plans/YYYY-MM-DD-<feature-name>.md`

Do not create unnecessary planning documents for trivial changes.

---

# 17. Test-Driven Development

Use:

`test-driven-development`

where practical.

Preferred cycle:

RED
→ GREEN
→ REFACTOR

For each behavior:

1. Write or update the relevant test.
2. Confirm the test fails for the expected reason.
3. Implement the smallest correct change.
4. Run the focused test.
5. Refactor when useful.
6. Run the focused test again.

Tests should validate behavior rather than implementation details whenever practical.

For bug fixes, create a regression test whenever feasible.

---

# 18. Implementation

Use:

`executing-plans`

for planned feature implementation.

Implement incrementally.

Prefer:

small change
→ focused verification
→ next change

over:

large implementation
→ debug everything at the end

Reuse existing:

- components
- schemas
- utilities
- domain services
- repositories
- API clients
- types

Do not introduce a new abstraction when an existing repository pattern already solves the problem.

Do not add dependencies without a concrete need.

---

# 19. Verification

Before claiming completion, use:

`verification-before-completion`

Run the applicable repository checks.

Typical commands:

```bash
pnpm lint
pnpm check-types
pnpm test
pnpm build
````

---

# 20. Authentication Architecture

The authentication system is implemented per `docs/features/auth.md`.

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

The complete environment guide lives in `docs/infra/environment.md`. It documents which tool reads which file, the loading order, the deep link allowlist and the troubleshooting steps.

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

The AI of AIVO goes through one router, implemented per `docs/features/ai-routing.md`.

## Ownership

- `packages/ai` — the pure routing logic: the registry, the policies, the budgets, the escalation ladder and the cost estimation.
- `apps/api/src/features/ai/ai-models.config.ts` — the identifiers and the prices of the models. The only file that names a model.
- `apps/api/src/features/ai/ai.config.ts` — the resolution of the configuration from the Worker bindings.
- `apps/api/src/features/ai/ai.router.ts` — the execution, the fallback chain and the usage logging.
- `apps/api/src/features/ai/ai-gate.ts` — the switch that stops every call to a model.
- `apps/api/src/features/ai/ai-control.routes.ts` — the internal endpoints that turn the switch.
- `apps/api/src/features/ai/ai-usage.repository.ts` — the persistence of the usage.
- `apps/api/src/features/ai/ai-control.repository.ts` — the persistence of the switch.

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

The subscription is implemented per `docs/features/subscription.md`.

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
