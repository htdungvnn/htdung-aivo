# Frontend design

> [← AGENTS.md](../../AGENTS.md) · [All agent instructions](README.md)

This file is part of the instructions of the coding agents. The rules of the root `AGENTS.md` always apply.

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
