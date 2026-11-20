> [AIVO Onboarding Feature](README.md) · Part 5 of 6 · [← Previous](04-save-onboarding.md) · [Next →](06-definition-of-done.md)

# 54. Exit Handling

If the user attempts to leave:

```text
Answers already saved?
      ↓
YES
→ allow exit

Unsaved answer?
      ↓
save draft
→ exit
```

Avoid manipulative confirmation dialogs.

Example:

```text
Your progress is saved.
You can continue anytime.
```

---

# 55. Editing After Onboarding

Onboarding answers should not become permanently locked.

Relevant profile values should later be editable from:

```text
Profile
Settings
Goals
Plan preferences
```

Changing important planning inputs may require plan recalculation.

That recalculation behavior should be defined by the relevant planning feature rather than hidden inside profile editing.

---

# 56. Suggested Mobile Structure

```text
apps/mobile/src/features/onboarding/
├── screens/
├── components/
├── hooks/
├── api/
├── validation/
├── onboarding.types.ts
└── onboarding.store.ts
```

If Expo Router is used, route files should follow the repository's existing route structure.

Do not introduce a second navigation architecture.

---

# 57. Suggested Web Structure

```text
apps/web/src/features/onboarding/
├── components/
├── hooks/
├── api/
├── validation/
└── onboarding.types.ts
```

Actual routes must follow the existing Next.js structure.

---

# 58. Shared Contracts

Where appropriate:

```text
packages/types
packages/validation
```

may contain:

```text
Goal
ActivityLevel
TrainingExperience
WorkoutLocation
Request/response contracts
Validation schemas
```

Do not put React components or server database models into general shared contract packages.

---

# 59. Testing

## Unit Tests

Test:

```text
step validation
conditional-step logic
progress calculation
unit conversions
profile normalization
completion validation
```

## API Tests

Test:

```text
unauthenticated request rejected

load onboarding

save onboarding

resume onboarding

invalid input rejected

complete onboarding

duplicate completion request

plan-generation failure

completed user behavior
```

## Web

Use Playwright for at least:

```text
new user
→ onboarding
→ complete required steps
→ review
→ generate plan
→ plan ready
→ Home
```

Also test:

```text
back navigation

refresh/resume

validation

network/API failure

authenticated completed user bypasses onboarding
```

## Mobile

Verify:

```text
keyboard behavior
safe areas
back navigation
state restoration
orientation policy if supported
small-screen layout
iOS
Android
```

---

# 60. Onboarding State Machine

Conceptual state:

```text
NOT_STARTED
     ↓
IN_PROGRESS
     ↓
READY_TO_COMPLETE
     ↓
GENERATING_PLAN
     ↓
COMPLETED
```

Failure does not destroy progress:

```text
GENERATING_PLAN
     ↓
FAILED
     ↓
retry
     ↓
GENERATING_PLAN
```

Use explicit state rather than trying to infer every state from missing fields.

---

# 61. Initial Plan Boundary

Onboarding gathers inputs.

Plan generation owns calculation and recommendation logic.

Keep the boundary:

```text
Onboarding
     ↓
Normalized User Profile
     ↓
Plan Generation
     ↓
Initial Plan
```

Do not scatter calorie calculations, workout generation, or AI prompting across onboarding UI components.

---

# 62. Out of Scope

Initial onboarding does NOT need:

```text
medical diagnosis
medical history questionnaire
wearable connection
Apple Health integration
Google Health Connect integration
full meal planning
AI chat conversation
progress photos
subscriptions/payment
advanced body composition
social/community features
full equipment inventory
```

These should be separate features when needed.

---

# 63. Acceptance Criteria

## Entry

- [ ] Newly authenticated user with incomplete onboarding enters onboarding.
- [ ] Completed user goes to the main application.
- [ ] Server is authoritative for completion status.

## Goals

- [ ] User can select a primary goal.
- [ ] Goal is persisted.
- [ ] Unsupported values are rejected by the server.

## Profile

- [ ] Required planning inputs can be entered.
- [ ] Units are supported correctly.
- [ ] Client and server validate values.
- [ ] Optional inputs can be skipped.

## Activity

- [ ] User can select an activity level.
- [ ] Each level has understandable language.

## Training

- [ ] User can select experience level.
- [ ] User can select available training days.
- [ ] User can select typical workout duration.
- [ ] Supported workout environment/preferences can be selected.

## Nutrition

- [ ] Supported food preferences can be selected.
- [ ] Vietnam-first food context can be represented where used by the product.
- [ ] Dietary restriction input does not imply medical validation.

## Persistence

- [ ] Progress survives normal navigation.
- [ ] Refresh/relaunch does not unnecessarily restart onboarding.
- [ ] Existing draft can be resumed.
- [ ] API failure does not erase entered information.

## Review

- [ ] User sees a summary before completion.
- [ ] Relevant answers can be edited.

## Completion

- [ ] Required data is server validated.
- [ ] Initial plan generation is invoked.
- [ ] Duplicate submission does not create duplicate plans.
- [ ] Completion is set only after successful required operations.
- [ ] User reaches Plan Ready.
- [ ] User can continue into Home.

## Security & Privacy

- [ ] Onboarding APIs require authentication.
- [ ] User can only access their own onboarding state.
- [ ] Sensitive onboarding answers are not unnecessarily logged.
- [ ] Raw sensitive answers are not sent to generic analytics events.

## UI

- [ ] Mobile flow is responsive.
- [ ] Web flow is responsive.
- [ ] Loading states exist.
- [ ] Error states exist.
- [ ] Selected states are accessible.
- [ ] Keyboard navigation works on Web.
- [ ] Relevant screen-reader labels exist.

---

# 64. Implementation Workflow

Follow:

```text
AGENTS.md
```

For UI:

```text
Read this feature
      ↓
Inspect existing design system
      ↓
frontend-design
      ↓
writing-plans
      ↓
test-driven-development
      ↓
executing-plans
      ↓
verification-before-completion
```

Use:

```text
Context7
```

for current Expo, React Native, Next.js, Hono, validation, and related library documentation when required.

Use:

```text
Playwright
```

for Web onboarding-flow verification.

Use:

```text
Chrome DevTools
```

for Web console, network, rendering, accessibility, and performance investigation.

Use Cloudflare MCP only when onboarding implementation actually requires Cloudflare infrastructure or configuration.

Do not invoke every MCP automatically.

---

[AIVO Onboarding Feature](README.md) · Part 5 of 6 · [← Previous](04-save-onboarding.md) · [Next →](06-definition-of-done.md)
