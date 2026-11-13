# Onboarding Feature Implementation Plan

**Goal:** Implement the onboarding flow specified in `docs/features/onboarding.md`: after authentication, collect goal/body/activity/training/nutrition/sleep information, persist the draft server-side and generate an initial plan, with Web and Mobile clients each providing a mobile-first interactive UI.

**Architecture:** `apps/api` is the only authority (route → auth middleware → validation → OnboardingService → ProfileRepository / PlanRepository). Shared contracts live in `packages/types` (enums and DTOs) and `packages/validation` (zod schemas), plus a new `packages/units` (metric/imperial conversion, shared by Web and Mobile to avoid duplicate implementations on both sides) and a new `packages/onboarding-content` (step order, option copy, review summary, shared by Web and Mobile so both use the same questions and copy). Plan generation is a deterministic domain calculation (`PlanService`, Mifflin-St Jeor + activity factor + goal adjustment) and introduces no external AI calls; when required physiological inputs are missing it produces **no** calorie target and only produces training and activity targets.

**Tech Stack:** Hono 4 + Cloudflare Workers + D1 + Zod 4 + Vitest + Next.js (vinext) + Expo Router + Playwright

**Spec:** `docs/features/onboarding.md`

---

## Global Constraints

- The server is the only authority for the onboarding state and completion state; clients must not infer onboarding completion from local storage.
- The supported authentication methods are unchanged (Google / Facebook / Email OTP).
- Error responses always use `{ "error": { "code": "...", "message": "..." } }` and never leak internal errors.
- Onboarding data is sensitive health information: it must not be written to logs, must not enter analytics events, and must not be returned in plaintext to unrelated callers.
- Both the client and the server validate; the server validation guarantees data integrity while the client validation is only a UX concern.
- Clinical thresholds must not be invented; the ranges come from the product spec (age 13–100, height 100–250 cm, weight 30–300 kg).
- The completion flow must be re-entrant: repeated submissions must not generate duplicate plans, and the status is only marked completed after every server-side operation succeeds.
- No new dependencies (unit conversion uses the in-house `packages/units`).
- Web and Mobile share the same questions and copy (`packages/onboarding-content`); neither side may keep its own copy.
- TypeScript strict; Web uses the existing Tailwind tokens and Plus Jakarta Sans; Mobile uses the existing `ThemedText`/`Spacing` conventions.

## Review Focus

1. Unauthenticated calls to the onboarding endpoints → must return 401 and leak no user data.
2. Repeated calls to `POST /onboarding/complete` → idempotent, returning the same plan without creating a second plan record.
3. Completing with required fields missing → must return 400 `ONBOARDING_INCOMPLETE` and must not set the status to COMPLETED.
4. Plan generation fails → the status stays retryable and the answers the user already filled in must not be lost.
5. The client sends out-of-range values (age 5, height 900) → the server rejects them even when the client let them through.
6. Switching units and then backfilling/saving: the submitted values must be interpreted in the unit the user selected, and the server normalizes them to metric for storage.

---

## Task 1: Shared Contracts (types / validation / units / onboarding-content)

**Files:**

- Modify: `packages/types/src/index.ts`
- Modify: `packages/validation/src/index.ts`
- Create: `packages/units/{package.json,tsconfig.json,eslint.config.mjs,src/index.ts,src/index.test.ts}`
- Create: `packages/onboarding-content/{package.json,tsconfig.json,eslint.config.mjs,vitest.config.ts,src/*.ts}`

**Interfaces:**

- Produces: `packages/types` exports the onboarding enums (`Goal`, `ActivityLevel`, `TrainingExperience`, `WorkoutLocation`, `Equipment`, `WorkoutPreference`, `NutritionStyle`, `FoodContext`, `SleepRange`, `TrainingTime`, `UnitSystem`, `PhysiologicalProfile`, `DietaryRestrictionCategory`), `OnboardingStep`, `OnboardingStatus`, `OnboardingProfile`, `OnboardingStateResponse`, `OnboardingDraftRequest`, `InitialPlan`, `PlanSummary`, `OnboardingErrorCode`.
- Produces: `packages/validation` exports `onboardingDraftSchema` (single step/whole draft validation), `onboardingProfileSchema` (validation of the normalized server-side profile), `ONBOARDING_STEPS`, `REQUIRED_FIELDS_BY_STEP`.
- Produces: `packages/units` exports `toCentimeters`, `toKilograms`, `fromCentimeters`, `fromKilograms`, `formatHeight`, `formatWeight`, `parseHeightInput`, `parseWeightInput`.
- Produces: `packages/onboarding-content` exports `QUESTION_STEPS`, `nextStep`, `previousStep`, `stepNumber`, `TOTAL_STEPS`, the per-step copy and option copy (such as `GOAL_OPTIONS`), `STEP_TITLES`, `STEP_LEADS`, `STEP_CONTEXT`, `FIELDSET_LABELS`, `reviewRows`, `toggleValue`, so Web and Mobile share the same questions and copy.

**Steps:**

- [x] Write the `packages/units` unit tests (cm↔in, kg↔lb round trips, input parsing rejects empty strings and invalid values) and run `pnpm --filter @aivo/units test` to observe the failure.
- [x] Implement `packages/units` and make the tests pass.
- [x] Write the `packages/validation` unit tests: a valid draft passes, out-of-range age/height/weight are rejected, unknown enums are rejected, `workoutDaysPerWeek` only allows 1–7 and `workoutDurationMinutes` only allows 20/30/45/60/75.
- [x] Add the onboarding types to `packages/types` and merge them into the `ApiErrorCode` union; add the zod schemas to `packages/validation` and export them.
- [x] Run `pnpm --filter @aivo/types check-types`, `pnpm --filter @aivo/validation test` and `pnpm --filter @aivo/validation check-types`.

## Task 2: API Data Layer (Migrations + Repositories)

**Files:**

- Create: `apps/api/migrations/0002_aivo_onboarding.sql`
- Modify: `apps/api/src/db/types.ts`
- Create: `apps/api/src/db/repositories/onboarding.repository.ts`
- Modify: `apps/api/test/fakes/memory.ts`

**Interfaces:**

- Produces: the `OnboardingRepository` interface (`findProfile`, `saveProfile`, `createInitialPlan`, `findInitialPlan`) and the `ProfileRow`, `InitialPlanRow` types.
- Produces: `createD1OnboardingRepository(db)`.

**Steps:**

- [x] Write the migrations: `onboarding_profile` (`user_id` primary key, `status`, `data` JSON, `updated_at`, `completed_at`) and `initial_plan` (`id`, `user_id`, `data` JSON, `created_at`, with a unique index on `user_id` guaranteeing one initial plan per user).
- [x] Implement the D1 repository, using bound parameters for every statement.
- [x] Add the in-memory repository to `test/fakes/memory.ts`.
- [x] Run `pnpm --filter api test` and keep it green.

## Task 3: API Domain Layer (OnboardingService / PlanService)

**Files:**

- Create: `apps/api/src/features/onboarding/onboarding.errors.ts`
- Create: `apps/api/src/features/onboarding/plan.service.ts`
- Create: `apps/api/src/features/onboarding/onboarding.service.ts`
- Create: `apps/api/src/features/onboarding/plan.service.test.ts`
- Create: `apps/api/src/features/onboarding/onboarding.service.test.ts`

**Interfaces:**

- Produces: `PlanService.generate(profile): InitialPlan` (deterministic; `nutrition` is `null` when `age`/`heightCm`/`weightKg`/`physiologicalProfile` is missing).
- Produces: `OnboardingService.getState(userId)`, `saveDraft(userId, draft)`, `complete(userId)`.
- Produces: `OnboardingError` (`code` ∈ `OnboardingErrorCode`, `status`).

**Steps:**

- [x] Write the `PlanService` tests: goal adjustment (fat loss −15%, muscle gain +10%), the activity factor, grams of protein per kg, the step goal, and `nutrition === null` when physiological inputs are missing.
- [x] Implement `PlanService` and make the tests pass.
- [x] Write the `OnboardingService` tests: draft merge on save, completing with missing fields raises an error, repeated completion is idempotent (`createInitialPlan` is only called once).
- [x] Implement `OnboardingService` and make the tests pass.

## Task 4: API Route Layer

**Files:**

- Create: `apps/api/src/features/onboarding/onboarding.routes.ts`
- Create: `apps/api/src/features/onboarding/onboarding.routes.test.ts`
- Modify: `apps/api/src/index.ts`
- Modify: `apps/api/src/middleware/error.middleware.ts`

**Interfaces:**

- Produces: `GET /onboarding`, `PUT /onboarding`, `POST /onboarding/dismiss`, `POST /onboarding/complete` (all require authentication).
- Consumes: `requireAuth`, `OnboardingService`.

**Steps:**

- [x] Write the route tests: unauthenticated returns 401, GET returns the status and `currentStep`, PUT saves the draft, an invalid draft returns 400, complete returns the plan successfully, repeated complete is idempotent, and complete with missing fields returns 400.
- [x] Implement the routes (thin layer: param extraction → validation → service call → response mapping).
- [x] Mount `/onboarding/*` in `index.ts`, reusing the auth CORS rules.
- [x] Run `pnpm --filter api test` and `check-types`.

## Task 5: Web Client

**Files:**

- Create: `apps/web/src/features/onboarding/api.ts`
- Create: `apps/web/src/features/onboarding/components/{onboarding-progress,choice-card,number-stepper,onboarding-shell}.tsx`
- Create: `apps/web/src/features/onboarding/onboarding-flow.tsx`
- Create: `apps/web/app/onboarding/page.tsx`
- Modify: `apps/web/app/app/page.tsx` (redirect to `/onboarding` when onboarding is not complete)
- Create: `apps/web/e2e/onboarding.spec.ts`
- Create: `packages/onboarding-content/*` (steps, option copy, review summary, shared by Web and Mobile)

**Steps:**

- [x] Write the Playwright cases (intercepting the API): a new user completes the required steps → Review → plan generated → Plan Ready; an already onboarded user does not enter onboarding.
- [x] Implement the API client and the step definitions (step order, conditional target weight display, required field markers).
- [x] Implement the components and page: the progress bar, the choice cards, the age/height/weight inputs, the editable Review, the generating state and Plan Ready.
- [x] Run `pnpm --filter web test`, `check-types`, `lint` and `test:e2e`.

## Task 6: Mobile Client

**Files:**

- Create: `apps/mobile/src/features/onboarding/api.ts`
- Create: `apps/mobile/src/features/onboarding/theme.ts`
- Create: `apps/mobile/src/features/onboarding/guard.ts`
- Create: `apps/mobile/src/features/onboarding/hooks/use-onboarding.tsx`
- Create: `apps/mobile/src/features/onboarding/components/{typography,choice-card,number-stepper,onboarding-progress}.tsx`
- Create: `apps/mobile/src/features/onboarding/screens/onboarding-screen.tsx`
- Create: `apps/mobile/src/app/(onboarding)/{_layout.tsx,onboarding.tsx}`
- Modify: `apps/mobile/src/app/_layout.tsx` (after authentication, enter the onboarding group when onboarding is not complete)
- Modify: `apps/mobile/src/features/auth/hooks/use-auth.tsx` (expose `getToken` so other features can obtain the bearer credentials)

**Steps:**

- [x] Implement the API client (bearer credentials) and the onboarding context (the draft is kept separate from the server profile).
- [x] Implement the step rendering components and the screen (safe area, keyboard avoidance, large touch targets, progress bar, back and "continue later").
- [x] Modify the onboarding guard in the root layout (`resolveOnboardingGuard`, a pure function that can be unit tested).
- [x] Run `pnpm --filter mobile test`, `check-types` and `lint`.

## Task 7: End To End Verification And Documentation

**Files:**

- Modify: `docs/features/onboarding.md` (add notes if the implementation deviates from the spec)
- Modify: `docs/plans/2026-11-12-onboarding.md` (this file)

**Steps:**

- [x] Run `pnpm lint`, `pnpm check-types` and `pnpm test`.
- [x] Run the Web onboarding flow end to end with Playwright.
- [x] Run the Mobile onboarding flow end to end with the Expo web target (layout, touch targets, no console errors).
- [x] Review the diff and remove temporary code.

---

## Implementation Result And Deviations From The Spec

1. **New shared package `packages/onboarding-content`.** The spec suggests that Web and Mobile each maintain their own option copy and step definitions. To avoid drift between the two sides, the step order, option copy, review summary and `toggleValue` are unified in `packages/onboarding-content` and each side only keeps its own rendering layer.
2. **The exit flow uses a `dismissed` marker.** The spec requires that the user can exit midway and continue later. The server stores `dismissed` on `onboarding_profile` and returns it together with `GET /onboarding`, and the client uses it to decide between entering onboarding and entering the main app, which avoids the "bounced straight back after exiting" loop.
3. **The resume step is computed by the server.** The `currentStep` returned by `GET /onboarding` is the earlier of the stored step and the first step that still misses a required answer, so a partially completed onboarding is never silently skipped.
4. **No calorie target is produced when physiological inputs are missing.** When `age` / `heightCm` / `weightKg` / `physiologicalProfile` are incomplete, `PlanService` returns `nutrition: null` and only produces training and activity targets instead of inventing values.
5. **The Mobile route file is named `onboarding.tsx` instead of `index.tsx`.** Under Expo Router, `(onboarding)/index.tsx` would compete with `(tabs)/index.tsx` for the `/` path.
