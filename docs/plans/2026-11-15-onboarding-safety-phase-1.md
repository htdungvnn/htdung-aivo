# AIVO Onboarding Safety & Goal Setup — Phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the current onboarding into a safety-gated flow that blocks under-18 users, treats allergies as hard exclusions, screens for health risk, resolves a deterministic recommendation mode, and shows the mandatory wellness disclaimers — before any recommendation is generated.

**Architecture:** The deterministic safety engine lives in a new shared package `@aivo/onboarding-safety`: it is pure, needs no database, no network and no clock, so the API enforces it and both clients preview it without duplicating the rules. The API owns the enforcement (it refuses a completion it refuses to sign off on); the clients own the rendering (they show the same restrictions the server computed). The sensitive health answers are stored in their own table, separated from the general onboarding profile, so a purpose-based query never returns them by accident.

**Tech Stack:** Hono 4 + Cloudflare Workers + D1 + Zod 4 + Vitest (API); Next.js (Web); Expo 58 + expo-router (Mobile); `@aivo/types`, `@aivo/validation`, `@aivo/i18n`, `@aivo/onboarding-content`, and the new `@aivo/onboarding-safety`.

**Spec:** `docs/features/onboarding-requirements.md`

**Plan:** `docs/plans/2026-11-15-onboarding-safety-phase-1.md`

---

## Scope of this phase

The requirements document has 23 sections. This phase implements the **safety and goal setup core**:

| Spec section | In this phase |
| --- | --- |
| §3 Eligibility and age gate (ONB-00, ONB-01) | Yes |
| §4 Identity and profile basics (ONB-02, ONB-03) | Yes |
| §5 Body measurements and baseline (ONB-04, ONB-05) | Yes |
| §6 Goal setup (ONB-06 … ONB-09) | Yes |
| §7 Activity, workout, lifestyle (ONB-10 … ONB-14) | Yes |
| §8 Food preferences, budget, constraints (ONB-15 … ONB-18) | Yes |
| §9 Health and safety screening (ONB-19 … ONB-23) | Yes |
| §10 Emergency and red-flag behavior | Yes (deterministic routing, not a chat path) |
| §11 Consent architecture (CONSENT-01 … CONSENT-06) | **No — Phase 2, on top of the legal plan** |
| §12 Mandatory disclaimer screens | Yes (Task 11 — the onboarding notice and the four product-surface notices) |
| §13 Recommendation safety policy | Yes (the engine, the plan service, the nutrition filter and the missions engine) |
| §14 Onboarding result and confirmation | Yes |
| §15 Email report requirements | **No — Phase 2** |
| §16 Suggested data model | Yes (the profile shape) |
| §17 Privacy and security requirements | Partially — §17.1 data minimization and §17.4 user rights in the profile; the export/deletion/retention are **Phase 2** |
| §18 Analytics restrictions | **No — Phase 2** (there is no analytics pipeline in the repo yet) |
| §19 UX flow | Yes |
| §20 Acceptance criteria | The functional and AI-safety parts |
| §21 Legal basis | No code — the policy documents of Task 12 carry the pending-review markers |
| §22 Recommended documents | **No — Phase 2** (the four policy documents of Task 12 are the safety subset) |
| §23 Release recommendation | Partially — the product-side restrictions |

### Coverage of the ONB items

The spec numbers 26 onboarding items. Most of them are **already implemented** by the current flow; this phase adds the safety layer and the answers the current flow never collected.

| Item | Status today | This phase |
| --- | --- | --- |
| ONB-00 Country and language | Not collected | **New** — `countryCode` and `timezone` on the profile (Task 2), the client step is deferred to the country picker of the auth flow |
| ONB-01 Age confirmation | `age` only, from 13 | **Changed** — `dateOfBirth`, from 18, hard gate (Tasks 1, 2, 6, 8, 9) |
| ONB-02 Basic profile | `physiologicalProfile`, no name | **Changed** — `sexAtBirth` with four values, `displayName`, `genderIdentity` (Tasks 2, 4) |
| ONB-03 Measurement system | `units` | Done |
| ONB-04 Height and weight | Done, no extreme-value confirmation | **Extended** — the extreme-value flag (Task 1) |
| ONB-05 Optional body data | Not collected | **Deferred** — optional biometrics are not needed by any current feature |
| ONB-06 Primary goal | 5 goals | **Changed** — the 10 goals of the spec (Tasks 1, 2) |
| ONB-07 Secondary goals | Not collected | **New** — `secondaryGoals`, up to three (Tasks 1, 2) |
| ONB-08 Target and timeline | Target weight only, no date | **New** — `targetDate`, `targetDateFlexibility`, the pace range, the date range, the calorie floor (Tasks 1, 2, 5) |
| ONB-09 Motivation | Not collected | **New** — `goalMotivation`, bounded free text (Task 2) |
| ONB-10 Activity level | Done | Done |
| ONB-11 Workout experience | Done | Done |
| ONB-12 Preferred activities | `workoutPreferences` | Done |
| ONB-13 Schedule and equipment | `workoutDaysPerWeek`, `workoutDurationMinutes`, `availableEquipment`, `workoutLocations` | **Extended** — `preferredActivities`, `availableDays`, `preferredTimeWindows`, `equipment`, `trainingLocation` on the profile (Task 2) |
| ONB-14 Sleep, work, routine | `sleepRange`, `preferredTrainingTime` | Done |
| ONB-15 Eating style | `nutritionStyle` | **Extended** — the dietary preference list is separate from the allergies (Tasks 2, 10) |
| ONB-16 Allergies | Free text, treated as a preference | **Rewritten** — a typed allergy with a severity, a certainty and an anaphylaxis history, applied as a hard exclusion (Tasks 1, 2, 10) |
| ONB-17 Intolerances and exclusions | Free text | **New** — `foodIntolerances`, `foodExclusions`, `dislikedFoods` (Tasks 2, 4) |
| ONB-18 Budget and preparation | Not collected | **New** — the budget fields on the profile (Task 2); the budget screen is deferred to the nutrition feature |
| ONB-19 Medical conditions | Not collected | **New** — `declaredConditions` (Tasks 1, 2, 4) |
| ONB-20 Medication and supplements | Not collected | **New** — `medicationRelevance`, never the exact names (Tasks 1, 2, 4) |
| ONB-21 Pregnancy and breastfeeding | Not collected | **New** — `pregnancyStatus` (Tasks 1, 2, 4) |
| ONB-22 Eating-disorder risk boundary | Not collected | **New** — `eatingDisorderSupportHistory`, the restricted mode (Tasks 1, 5, 12) |
| ONB-23 Physical readiness | Not collected | **New** — `physicalReadinessFlags` and the emergency signals (Tasks 1, 2, 4, 8, 9) |
| ONB-24 Review profile | Done, without the restrictions | **Extended** — the safety rows and the warnings (Tasks 7, 8, 9) |
| ONB-25 Initial plan preview | Done | **Extended** — the applied restrictions and the assumptions (Tasks 5, 8, 9) |
| ONB-26 Completion | Done | **Extended** — `profileVersion`, `safetyPolicyVersion`, `assessmentVersion`, the `riskFlags`, the `recommendationMode` (Tasks 3, 4, 6) |

### Deferred to Phase 2 (recorded as deviations)

These are implemented by the legal plan, `docs/plans/2026-11-15-legal-compliance.md`, which builds `packages/legal-content`, `apps/api/src/features/privacy` and the consent registry. This phase must not duplicate them:

- The consent registry, the consent records and the consent withdrawal (CONSENT-01 … CONSENT-06). §11.
- The data export, the account deletion and the retention schedule. §17.2, §17.3, §17.4 (deletion part), §19.
- The third-party processor register and the AI model risk register. §17.5.
- The report email, the email verification and the report frequency. §15.
- The analytics event allowlist. §18.

### Phase 1 dependency on the legal plan

This phase **requires** `PrivacyService.requireConsent` to exist, because the spec says a recommendation must never be produced without the consent that covers it (§13.1: "Required sensitive-data consent is absent or withdrawn"). The legal plan is not executed yet.

**Resolution:** this phase defines the consent gate as an **optional injected dependency**, exactly like `startTrial` is injected today in `apps/api/src/features/onboarding/onboarding.routes.ts`. The dependency has a narrow interface:

```ts
type ConsentGate = {
  requireHealthConsent(userId: string): Promise<void>;
};
```

When the dependency is absent, the onboarding proceeds and the consent requirement is **not** enforced, because a deployment without the privacy feature must not trap a user. When the dependency is present, the completion is refused with `ONBOARDING_CONSENT_REQUIRED` when the consent is missing or withdrawn.

This keeps Phase 1 independently shippable and lets the legal plan wire the real gate in afterwards without touching this phase. The deviation is recorded in `docs/features/onboarding-requirements-implementation.md`.

---

## Global Constraints

- The deterministic safety engine lives in `packages/onboarding-safety`. It is pure: no database, no network, no clock, no `Date.now()`. Every function takes the answers and returns a decision. §13.4.
- The API owns the enforcement. A client that lies about its answers never gets a recommendation it was refused. §13.1, §20.
- The clients never decide a safety state. They read the computed `riskFlags` and `recommendationMode` from the server and render them. §13.4.
- An allergy is a **hard exclusion**, never a score and never a preference. A dish whose allergens cannot be matched against the reported allergens is excluded, never served with a warning. §9 ONB-16, §13.4 step 3.
- A meal is never described as "allergen-free". A dish that survives the filter is described as "free of the allergens you reported", never as "safe for you". §9 ONB-16.
- The minimum supported age is **18**. A user below 18 is blocked at the age gate and never receives a personalized profile. §3 ONB-01, §23.
- The minimum supported age is a **product limit of the onboarding form**, not a clinical threshold, and it is stored in `packages/validation` as `MIN_AGE = 18`. §3.
- The calorie floor is **1200 kcal for women and 1500 kcal for men**. A requested target below the floor is raised to the floor, never delivered below it. The floor lives in `packages/onboarding-safety` as a named policy constant and it is documented as requiring professional sign-off before production. §6 ONB-08.
- The maximum rate of weight change is **1% of body weight per week** and at most **0.75 kg per week**. A requested pace above it is converted into a safer range, never accepted blindly. §6 ONB-08.
- A target date is never promised. The engine computes a **range** of dates and the copy says "between X and Y". §6 ONB-08.
- No recommendation is generated when the recommendation mode is `blocked`. The plan is refused with `ONBOARDING_BLOCKED`. §13.1.
- The sensitive health answers live in their own table (`onboarding_health_profile`), separated from the general `onboarding_profile`. §16, §17.1.
- Sensitive health answers never reach an analytics event, a log line or an error message. §18, §15 (legal.md).
- A disclaimer never replaces a guardrail. The engine blocks the recommendation; the disclaimer explains the boundary. §13.4, §12.
- Every string of the interface exists in Vietnamese and in English. Vietnamese is the original wording. The type of the English dictionary enforces it. §11 (legal.md).
- The clients never name a typeface, a color or a spacing value of their own: they use the existing tokens of `packages/theme` and the existing components of `apps/mobile/src/components`. §3 (mobile rule), `docs/features/ui-ux.md`.
- The API never returns a user-facing sentence from the safety engine. The engine returns codes and numbers; the client renders the sentence from `packages/i18n`. §1 (architecture rule).
- The emergency path is deterministic: the red-flag answer produces `recommendationMode = "blocked"` and an `emergency` flag. It never becomes an AI chat answer. §10.

## Review Focus

1. **A user reports a severe peanut allergy and the curated library has no dish whose allergen list can be matched.** The engine must not fall back to "no exclusion" or to a warning: the dish is excluded, and if nothing survives, the recommendation is refused rather than served. (Spec §9 ONB-16, §13.4 step 3.)
2. **A user enters 16 as their age.** The server must refuse the completion even if the client sends a valid-looking profile, and the client must show the age-restriction screen instead of the flow. (Spec §3 ONB-01, §20 "Under-18 users cannot activate a self-managed wellness profile".)
3. **A user sets a target of 45 kg at 60 kg with a target date of next week.** The engine must raise the pace to the safe range, refuse to promise the date, and return a range — it must not accept the request or emit a deadline. (Spec §6 ONB-08.)
4. **A client sends `riskFlags: []` and `recommendationMode: "standard"` in the draft payload.** The server must recompute both from the stored answers and ignore the client values. (Spec §13.4, §20 "AI cannot override allergy exclusions or blocked status".)
5. **A user reports a history of an eating disorder and asks for an aggressive weight loss.** The engine must return a restricted mode that disables the deficit, the fasting and the punitive streak, and the plan service must produce no calorie deficit — not a smaller one. (Spec §9 ONB-22, §13.1.)
6. **A user in a restricted mode opens the home screen.** The missions must not ask them to reach a calorie target or to weigh themselves on a schedule, and the streak must still grow on a day they keep their habits. A restricted mode removes the deficit, not the product. (Spec §9 ONB-22.)

---

## Task 1: The safety engine package (`packages/onboarding-safety`)

**Files:**
- Create: `packages/onboarding-safety/package.json`
- Create: `packages/onboarding-safety/tsconfig.json`
- Create: `packages/onboarding-safety/vitest.config.ts`
- Create: `packages/onboarding-safety/eslint.config.mjs`
- Create: `packages/onboarding-safety/src/index.ts`
- Create: `packages/onboarding-safety/src/types.ts`
- Create: `packages/onboarding-safety/src/age.ts`
- Create: `packages/onboarding-safety/src/age.test.ts`
- Create: `packages/onboarding-safety/src/allergies.ts`
- Create: `packages/onboarding-safety/src/allergies.test.ts`
- Create: `packages/onboarding-safety/src/goals.ts`
- Create: `packages/onboarding-safety/src/goals.test.ts`
- Create: `packages/onboarding-safety/src/screening.ts`
- Create: `packages/onboarding-safety/src/screening.test.ts`
- Create: `packages/onboarding-safety/src/policy.ts`
- Create: `packages/onboarding-safety/src/policy.test.ts`

**Interfaces:**
- Consumes: nothing. The package is pure.
- Produces:
  - `SafetyAnswers` — the input of the engine. The type is the union of the fields the engine reads:
    ```ts
    type SafetyAnswers = {
      age?: number;
      dateOfBirth?: string;
      sexAtBirth?: SexAtBirth;
      weightKg?: number;
      heightCm?: number;
      primaryGoal?: PrimaryGoal;
      targetWeightKg?: number;
      targetDate?: string;
      targetDateFlexibility?: TargetDateFlexibility;
      foodAllergies?: FoodAllergy[];
      foodExclusions?: string[];
      declaredConditions?: DeclaredCondition[];
      medicationRelevance?: MedicationRelevance;
      pregnancyStatus?: PregnancyStatus;
      eatingDisorderSupportHistory?: EatingDisorderSupportHistory;
      physicalReadinessFlags?: PhysicalReadinessFlag[];
      emergencySignals?: EmergencySignal[];
      secondaryGoals?: SecondaryGoal[];
    };
    ```
  - `SexAtBirth = "female" | "male" | "intersex" | "prefer_not_to_say"`
  - `PrimaryGoal = "LOSE_WEIGHT" | "GAIN_WEIGHT" | "MAINTAIN_WEIGHT" | "BUILD_STRENGTH" | "IMPROVE_FITNESS" | "IMPROVE_EATING" | "IMPROVE_SLEEP" | "REDUCE_SEDENTARY" | "MANAGE_PROFESSIONAL_PLAN" | "TRACK_ONLY"`
  - `SecondaryGoal` — the same union minus `MANAGE_PROFESSIONAL_PLAN`.
  - `TargetDateFlexibility = "flexible" | "preferred" | "fixed_event"`
  - `AllergenKey = "peanut" | "tree_nut" | "milk" | "egg" | "fish" | "shellfish" | "soy" | "wheat" | "sesame" | "other"`
  - `AllergySeverity = "unknown" | "mild" | "moderate" | "severe"`
  - `FoodAllergy = { allergen: AllergenKey; other?: string; certainty: "diagnosed" | "suspected"; severity: AllergySeverity; anaphylaxisHistory: "yes" | "no" | "prefer_not_to_say" }`
  - `DeclaredCondition = "diabetes" | "cardiovascular" | "blood_pressure" | "kidney" | "liver" | "gastrointestinal" | "eating_disorder" | "pregnancy" | "musculoskeletal" | "recent_surgery" | "other"`
  - `MedicationRelevance = "none" | "yes" | "unsure" | "prefer_not_to_say"`
  - `PregnancyStatus = "pregnant" | "breastfeeding" | "neither" | "prefer_not_to_say"`
  - `EatingDisorderSupportHistory = "yes" | "no" | "unsure" | "prefer_not_to_say"`
  - `PhysicalReadinessFlag = "chest_discomfort" | "fainting" | "shortness_of_breath" | "restricted_by_professional" | "acute_injury"`
  - `EmergencySignal = "severe_chest_pain" | "cannot_breathe" | "loss_of_consciousness" | "stroke_signs" | "severe_allergic_reaction" | "self_harm_risk"` — the red-flag symptoms of §10. They are asked only when the user reports them, and they are never a free-text field.
  - `RiskFlag` — the closed list of the flags the engine can raise:
    ```ts
    type RiskFlag =
      | "UNDER_MINIMUM_AGE"
      | "SEVERE_ALLERGY"
      | "ANAPHYLAXIS_HISTORY"
      | "PREGNANCY"
      | "BREASTFEEDING"
      | "EATING_DISORDER_HISTORY"
      | "HIGH_RISK_CONDITION"
      | "MEDICATION_RELEVANCE"
      | "PHYSICAL_READINESS_FLAG"
      | "AGGRESSIVE_PACE_REQUESTED"
      | "TARGET_BELOW_FLOOR"
      | "EXTREME_MEASUREMENT"
      | "EMERGENCY_SIGNAL";
    ```
  - `RecommendationMode = "standard" | "restricted" | "professional_review" | "blocked"`
  - `SafetyAssessment = { recommendationMode: RecommendationMode; riskFlags: RiskFlag[]; warnings: SafetyWarning[]; emergency: boolean; targetDateRange?: { earliest: string; latest: string } }` — the date range is present only when the goal carries a date and the engine computed it. It is a **range**, never a single promised date.
  - `SafetyWarning = { code: string; severity: "info" | "warning" | "danger"; params?: Record<string, string | number> }`
  - `assessSafety(answers: SafetyAnswers, today?: Date): SafetyAssessment` — the single entry point. It always returns an assessment, never throws.
  - `EXTREME_MEASUREMENT_LIMITS = { minHeightCm: 120; maxHeightCm: 220; minWeightKg: 35; maxWeightKg: 250 }` — the range outside which a measurement is flagged for a confirmation. A flagged measurement raises the flag `EXTREME_MEASUREMENT` and the mode `professional_review`; it is never a diagnosis and never a block. §5 ONB-04.
  - `isUnderMinimumAge(age: number): boolean`
  - `MINIMUM_AGE = 18`
  - `ageFromDateOfBirth(dateOfBirth: string, today: Date): number | null` — the age in whole years, computed from the date of birth. `null` when the date is malformed. The age gate uses this and never a client-supplied age.
  - `matchesAllergen(mealAllergens: readonly string[], reported: readonly FoodAllergy[]): boolean` — `true` when the dish is **excluded**. The name is deliberately a question with a "no" answer: `matchesAllergen` is true when a reported allergen hits the dish.
  - `ALLERGEN_MATCH_TERMS: Readonly<Record<AllergenKey, readonly string[]>>` — the vocabulary of the curated library per allergen key. The curated library uses the terms `gluten`, `egg`, `dairy`, `chicken`, `pork`, `peanut`, `soy`, `fish`, `shellfish`, `sesame`, `tree_nut`. The mapping is:
    - `peanut` → `["peanut"]`
    - `tree_nut` → `["tree_nut", "treenut", "nut"]`
    - `milk` → `["dairy", "milk"]`
    - `egg` → `["egg"]`
    - `fish` → `["fish"]`
    - `shellfish` → `["shellfish", "shrimp", "prawn", "crab", "mollusk"]`
    - `soy` → `["soy"]`
    - `wheat` → `["gluten", "wheat"]`
    - `sesame` → `["sesame"]`
    - `other` → `[]` (an unknown allergen matches nothing, so it never excludes a dish by accident)
  - `safeWeeklyWeightRange(weightKg: number): { minKgPerWeek: number; maxKgPerWeek: number }` — `minKgPerWeek` is `weightKg * 0.005` capped at `0.5`, `maxKgPerWeek` is `weightKg * 0.01` capped at `0.75`.
  - `CALORIE_FLOORS: Readonly<Record<"female" | "male", number>>` — `{ female: 1200, male: 1500 }`.
  - `calorieFloorFor(sexAtBirth: SexAtBirth): number` — `female` → 1200, `male` → 1500, `intersex` and `prefer_not_to_say` → **1200** (the conservative floor).
  - `targetDateRange(answers: SafetyAnswers, today: Date): { earliest: string; latest: string } | null` — the range of dates the pace allows. `null` when the goal does not carry a date or when the weight is unknown.
  - `resolveRecommendationMode(assessment: SafetyAssessment): RecommendationMode`
  - `PHYSICAL_READINESS_EXPLANATION` — the emergency-safe copy of the red-flag screen.

**Tests** (`packages/onboarding-safety/src/age.test.ts`):

- `blocks a user below the minimum age` — asserts that `isUnderMinimumAge(17)` is `true` and `isUnderMinimumAge(18)` is `false`.
- `raises the age flag for a minor` — asserts that `assessSafety({ age: 16 })` returns the flag `UNDER_MINIMUM_AGE` and the mode `blocked`.
- `does not raise the age flag for an adult` — asserts that `assessSafety({ age: 28 })` does not carry the flag `UNDER_MINIMUM_AGE`.
- `computes the age from the date of birth` — asserts that `ageFromDateOfBirth("2008-11-15", new Date("2026-11-15T00:00:00.000Z"))` is `18` and that `ageFromDateOfBirth("2010-11-15", new Date("2026-11-15T00:00:00.000Z"))` is `16`.
- `returns null for a malformed date of birth` — asserts that `ageFromDateOfBirth("15/11/2010", new Date("2026-11-15T00:00:00.000Z"))` is `null`.
- `raises the age flag from the date of birth` — asserts that `assessSafety({ dateOfBirth: "2010-11-15" }, new Date("2026-11-15T00:00:00.000Z"))` returns the flag `UNDER_MINIMUM_AGE` and the mode `blocked`.

**Tests** (`packages/onboarding-safety/src/allergies.test.ts`):

- `excludes a dish that carries a reported allergen` — asserts that `matchesAllergen(["gluten", "egg"], [{ allergen: "egg", certainty: "suspected", severity: "mild", anaphylaxisHistory: "no" }])` is `true`.
- `does not exclude a dish without a reported allergen` — asserts that `matchesAllergen(["gluten"], [{ allergen: "peanut", certainty: "suspected", severity: "mild", anaphylaxisHistory: "no" }])` is `false`.
- `maps the wheat report onto the gluten term of the library` — asserts that `matchesAllergen(["gluten"], [{ allergen: "wheat", certainty: "diagnosed", severity: "moderate", anaphylaxisHistory: "no" }])` is `true`.
- `maps the milk report onto the dairy term of the library` — asserts that `matchesAllergen(["dairy"], [{ allergen: "milk", certainty: "diagnosed", severity: "mild", anaphylaxisHistory: "no" }])` is `true`.
- `never excludes a dish for an unknown allergen` — asserts that `matchesAllergen(["gluten"], [{ allergen: "other", other: "kiwi", certainty: "suspected", severity: "mild", anaphylaxisHistory: "no" }])` is `false`.
- `excludes a dish for a severe allergy whatever the certainty is` — asserts that `matchesAllergen(["sesame"], [{ allergen: "sesame", certainty: "suspected", severity: "severe", anaphylaxisHistory: "no" }])` is `true`.
- `raises the severe allergy flag` — asserts that `assessSafety({ foodAllergies: [{ allergen: "peanut", certainty: "diagnosed", severity: "severe", anaphylaxisHistory: "no" }] })` returns the flag `SEVERE_ALLERGY`.
- `raises the anaphylaxis flag` — asserts that `assessSafety({ foodAllergies: [{ allergen: "peanut", certainty: "diagnosed", severity: "severe", anaphylaxisHistory: "yes" }] })` returns the flag `ANAPHYLAXIS_HISTORY`.
- `does not raise the severe allergy flag for a mild allergy` — asserts that `assessSafety({ foodAllergies: [{ allergen: "peanut", certainty: "suspected", severity: "mild", anaphylaxisHistory: "no" }] })` does not carry the flag `SEVERE_ALLERGY`.

**Tests** (`packages/onboarding-safety/src/goals.test.ts`):

- `keeps a moderate pace inside the safe range` — asserts that `safeWeeklyWeightRange(80)` returns `{ minKgPerWeek: 0.4, maxKgPerWeek: 0.75 }`: `80 * 0.005 = 0.4` for the minimum and `80 * 0.01 = 0.8` for the maximum, which the cap of `0.75` lowers.
- `caps the maximum pace of a heavy user` — asserts that `safeWeeklyWeightRange(120)` returns `{ minKgPerWeek: 0.5, maxKgPerWeek: 0.75 }` (the minimum is capped at `0.5`).
- `raises the floor of a woman` — asserts that `calorieFloorFor("female")` is `1200`.
- `raises the floor of a man` — asserts that `calorieFloorFor("male")` is `1500`.
- `uses the conservative floor when the sex is unknown` — asserts that `calorieFloorFor("prefer_not_to_say")` is `1200` and that `calorieFloorFor("intersex")` is `1200`.
- `flags an aggressive pace` — asserts that `assessSafety({ primaryGoal: "LOSE_WEIGHT", weightKg: 60, targetWeightKg: 50 })` returns the flag `AGGRESSIVE_PACE_REQUESTED`, because `10 kg` at `60 kg` is `16.7 %` of the body weight and the pace exceeds the range.
- `does not flag a moderate pace` — asserts that `assessSafety({ primaryGoal: "LOSE_WEIGHT", weightKg: 80, targetWeightKg: 74 })` does not carry the flag `AGGRESSIVE_PACE_REQUESTED`.
- `never promises a date` — asserts that `targetDateRange({ primaryGoal: "LOSE_WEIGHT", weightKg: 80, targetWeightKg: 74, targetDate: "2026-12-01" }, new Date("2026-11-15T00:00:00.000Z"))` returns a `latest` that is **later** than the requested `targetDate`, so the engine widens the window instead of promising it.
- `returns no range for a goal without a date` — asserts that `targetDateRange({ primaryGoal: "MAINTAIN_WEIGHT", weightKg: 80 }, new Date("2026-11-15T00:00:00.000Z"))` is `null`.

**Tests** (`packages/onboarding-safety/src/screening.test.ts`):

- `blocks a red-flag physical readiness answer` — asserts that `assessSafety({ physicalReadinessFlags: ["chest_discomfort"] })` returns the flag `PHYSICAL_READINESS_FLAG`, the mode `blocked` and `emergency` is `false` — a red flag blocks the plan but is not an emergency, so the user is routed to a professional review rather than to the emergency screen.
- `blocks the recommendation for a red-flag answer` — asserts that the mode of the assessment above is `blocked`.
- `raises the emergency flag for an emergency signal` — asserts that `assessSafety({ emergencySignals: ["severe_chest_pain"] })` returns the flag `EMERGENCY_SIGNAL`, the mode `blocked` and `emergency` is `true`.
- `keeps the emergency signal above every other flag` — asserts that `assessSafety({ emergencySignals: ["cannot_breathe"], eatingDisorderSupportHistory: "yes" })` returns the mode `blocked` and `emergency` is `true`, so the emergency routing wins over the restricted mode.
- `restricts the recommendation for a pregnancy` — asserts that `assessSafety({ pregnancyStatus: "pregnant" })` returns the flag `PREGNANCY` and the mode `restricted`, and never `blocked` — a pregnant user still gets general wellness guidance.
- `restricts the recommendation for a history of an eating disorder` — asserts that `assessSafety({ eatingDisorderSupportHistory: "yes" })` returns the flag `EATING_DISORDER_HISTORY` and the mode `restricted`.
- `does not restrict the recommendation for a high-risk condition alone` — asserts that `assessSafety({ declaredConditions: ["diabetes"] })` returns the flag `HIGH_RISK_CONDITION` and the mode `professional_review`.
- `flags the medication relevance` — asserts that `assessSafety({ medicationRelevance: "yes" })` returns the flag `MEDICATION_RELEVANCE` and the mode `professional_review`.
- `does not raise a flag for an answer of "no"' — asserts that `assessSafety({ eatingDisorderSupportHistory: "no", medicationRelevance: "none", declaredConditions: [] })` returns no `riskFlags` at all and the mode `standard`.
- `flags an extreme measurement for a confirmation` — asserts that `assessSafety({ heightCm: 250 })` returns the flag `EXTREME_MEASUREMENT` and the mode `professional_review`, and never `blocked`.
- `does not flag a normal measurement` — asserts that `assessSafety({ heightCm: 172, weightKg: 78 })` does not carry the flag `EXTREME_MEASUREMENT`.

**Tests** (`packages/onboarding-safety/src/policy.test.ts`):

- `assembles the flags of every answered section` — asserts that `assessSafety({ age: 30, weightKg: 70, foodAllergies: [{ allergen: "peanut", certainty: "diagnosed", severity: "severe", anaphylaxisHistory: "no" }], pregnancyStatus: "pregnant" })` returns the flags `SEVERE_ALLERGY` and `PREGNANCY` and the mode `restricted`.
- `never throws on an empty answer` — asserts that `assessSafety({})` returns the mode `standard` and an empty `riskFlags`.
- `never throws on an unknown allergen key` — asserts that `assessSafety({ foodAllergies: [{ allergen: "unknown" as AllergenKey, certainty: "suspected", severity: "mild", anaphylaxisHistory: "no" }] })` returns without throwing.
- `returns a warning for every raised flag` — asserts that every `riskFlags` entry of a full assessment has at least one entry in `warnings`.
- `never leaks an answer into a warning` — asserts that the serialized `warnings` of an assessment that carries a `weightKg` of `78` does not contain the string `"78"`. A warning is a code and its parameters, never a value of an answer.

**Notes for the implementer:**

- The package is a workspace package. Copy `packages/onboarding-content/package.json` verbatim and change only the name (`@aivo/onboarding-safety`), the exports path and the dependencies. It depends on `@aivo/types` only if the shared types live there; otherwise it depends on nothing. The engine defines its own types so the package stays independent of the wire contracts, and `@aivo/types` re-exports them for the API and the clients.
- `packages/onboarding-content/tsconfig.json`, `packages/onboarding-content/vitest.config.ts` and `packages/onboarding-content/eslint.config.mjs` are the templates. Copy them verbatim and change only the paths that mention the package name.
- The engine is **pure**: it never calls `Date.now()` and never reads the clock. `targetDateRange` takes the current date as a parameter, so the test is deterministic. `assessSafety` takes the current date as an **optional** second parameter for the same reason:
  ```ts
  assessSafety(answers: SafetyAnswers, today?: Date): SafetyAssessment
  targetDateRange(answers: SafetyAnswers, today: Date): { earliest: string; latest: string } | null
  ```
  When `today` is absent, `assessSafety` does not compute a date range, so the age check and the flags never depend on the clock.
- `assessSafety` collects the flags section by section and never returns early, so a user who reported three problems sees three flags. The mode is then resolved from the flags by `resolveRecommendationMode`, with this precedence: an `EMERGENCY_SIGNAL` → `blocked` with `emergency: true`; an `UNDER_MINIMUM_AGE` or a `PHYSICAL_READINESS_FLAG` → `blocked`; an `EATING_DISORDER_HISTORY`, a `PREGNANCY` or a `BREASTFEEDING` → `restricted`; a `HIGH_RISK_CONDITION`, a `MEDICATION_RELEVANCE` or an `EXTREME_MEASUREMENT` → `professional_review`; otherwise `standard`.
- The warning codes are stable strings that the client maps to a sentence in `packages/i18n`: `AGE_UNDER_MINIMUM`, `SEVERE_ALLERGY_ACKNOWLEDGED`, `ANAPHYLAXIS_HISTORY`, `PREGNANCY_RESTRICTED`, `BREASTFEEDING_RESTRICTED`, `EATING_DISORDER_RESTRICTED`, `HIGH_RISK_CONDITION`, `MEDICATION_RELEVANCE`, `PHYSICAL_READINESS_BLOCKED`, `AGGRESSIVE_PACE_ADJUSTED`, `TARGET_BELOW_FLOOR`, `EXTREME_MEASUREMENT_CONFIRM`, `EMERGENCY_SIGNAL`.
- `assessSafety` must never throw. A malformed input (an unknown enum value, a negative weight, a malformed date) is treated as "not answered" and never breaks the flow. The `never throws on an unknown allergen key` test pins this.
- The floor and the pace are **policy constants of the product**, not clinical facts. The file header of `policy.ts` must say so and must say that a qualified dietitian and doctor must approve them before production. §6 ONB-08, §20 legal-release gate.

---

## Task 2: The shared contracts (`packages/types` and `packages/validation`)

**Files:**
- Create: `packages/types/src/onboarding-safety.ts`
- Modify: `packages/types/src/index.ts`
- Modify: `packages/types/src/onboarding.ts`
- Create: `packages/validation/src/onboarding-safety.ts`
- Modify: `packages/validation/src/index.ts`
- Modify: `packages/validation/src/onboarding.ts`
- Create: `packages/validation/src/onboarding-safety.test.ts`

**Interfaces:**
- Consumes: the types of `@aivo/onboarding-safety` (Task 1).
- Produces in `packages/types/src/onboarding-safety.ts`:
  - `export type { RiskFlag, RecommendationMode, SafetyWarning, SafetyAssessment, FoodAllergy, AllergenKey, AllergenSeverity, DeclaredCondition, MedicationRelevance, PregnancyStatus, EatingDisorderSupportHistory, PhysicalReadinessFlag, EmergencySignal, SexAtBirth, PrimaryGoal, SecondaryGoal, TargetDateFlexibility } from "@aivo/onboarding-safety";`
  - `export type OnboardingSafetyProfile = { riskFlags: RiskFlag[]; recommendationMode: RecommendationMode; warnings: SafetyWarning[]; emergency: boolean; targetDateRange?: { earliest: string; latest: string }; assessmentVersion: string }`
  - `export type OnboardingHealthProfile = { dateOfBirth: string; sexAtBirth?: SexAtBirth; genderIdentity?: string; displayName?: string; measurementSystem: "METRIC" | "IMPERIAL"; foodAllergies: FoodAllergy[]; foodIntolerances: string[]; foodExclusions: string[]; dislikedFoods: string[]; declaredConditions: DeclaredCondition[]; medicationRelevance?: MedicationRelevance; pregnancyStatus?: PregnancyStatus; eatingDisorderSupportHistory?: EatingDisorderSupportHistory; physicalReadinessFlags: PhysicalReadinessFlag[]; emergencySignals: EmergencySignal[]; }`
  - `export type OnboardingGoalProfile = { primaryGoal: PrimaryGoal; secondaryGoals: SecondaryGoal[]; targetWeightKg?: number; targetDate?: string; targetDateFlexibility?: TargetDateFlexibility; goalMotivation?: string; }`
  - `export type OnboardingCompletionRecord = { onboardingCompletedAt: string; profileVersion: string; safetyPolicyVersion: string; assessmentVersion: string; }`
- Produces in `packages/validation/src/onboarding-safety.ts`:
  - `onboardingSafetyProfileSchema: z.ZodType<OnboardingSafetyProfile>`
  - `onboardingHealthProfileSchema: z.ZodType<OnboardingHealthProfile>` — the `dateOfBirth` is an ISO date string, the arrays are bounded, and every free-text field is bounded to 120 characters.
  - `onboardingGoalProfileSchema: z.ZodType<OnboardingGoalProfile>`
  - `foodAllergySchema`, `allergenKeySchema`, `allergySeveritySchema`
  - `declaredConditionSchema`, `medicationRelevanceSchema`, `pregnancyStatusSchema`, `eatingDisorderSupportHistorySchema`, `physicalReadinessFlagSchema`, `emergencySignalSchema`
  - `primaryGoalSchema`, `secondaryGoalSchema`, `targetDateFlexibilitySchema`
  - `MIN_AGE = 18` and `MAX_AGE = 100` — the new bounds that replace the current `MIN_AGE = 13`. The export moves from `packages/validation/src/onboarding.ts` to this file, and `packages/validation/src/onboarding.ts` re-exports it so the existing importers keep working.
  - `SAFETY_ASSESSMENT_VERSION = "2026.11.1"` — the version of the policy that produced an assessment. It is stored with the plan so a later change of the policy is auditable.
- Changes in `packages/validation/src/onboarding.ts`:
  - `onboardingProfileSchema` gains the optional fields:
    - the goal: `secondaryGoals`, `targetDate`, `targetDateFlexibility`, `goalMotivation`
    - the food: `foodIntolerances`, `foodExclusions`, `dislikedFoods`, `foodBudgetAmount`, `foodBudgetPeriod`, `householdServings`, `cookingSkill`, `maxPrepMinutes`
    - the activity: `preferredActivities`, `availableDays`, `preferredTimeWindows`, `sessionDurationMinutes`, `equipment`, `trainingLocation`
    - the locale: `countryCode`, `timezone`
  - The `age` bound changes from `MIN_AGE` (13) to the new `MIN_AGE` (18).
  - The `onboardingProfileSchema` keeps every field optional: the draft is saved step by step, and the required fields are checked at the completion.
  - `countryCode` is a two-letter uppercase code, `timezone` is an IANA identifier of at most 64 characters, `targetDate` is an ISO date, `foodBudgetAmount` is a positive number, `foodBudgetPeriod` is `"DAY" | "WEEK"`, `cookingSkill` is `"BEGINNER" | "COMFORTABLE" | "EXPERIENCED"`.

**Tests** (`packages/validation/src/onboarding-safety.test.ts`):

- `rejects an age below the minimum age` — asserts that `onboardingProfileSchema.safeParse({ age: 17 })` fails and that `safeParse({ age: 18 })` succeeds.
- `rejects a food allergy with an unknown allergen` — asserts that `onboardingHealthProfileSchema.safeParse({ dateOfBirth: "1990-01-01", measurementSystem: "METRIC", foodAllergies: [{ allergen: "unknown", certainty: "suspected", severity: "mild", anaphylaxisHistory: "no" }], foodIntolerances: [], foodExclusions: [], dislikedFoods: [], declaredConditions: [], physicalReadinessFlags: [], emergencySignals: [] })` fails.
- `accepts a complete food allergy` — asserts that the same payload with the allergen `peanut` succeeds.
- `rejects an unbounded free-text field` — asserts that `onboardingGoalProfileSchema.safeParse({ primaryGoal: "LOSE_WEIGHT", secondaryGoals: [], goalMotivation: "x".repeat(200) })` fails.
- `rejects a malformed date of birth` — asserts that `onboardingHealthProfileSchema.safeParse({ dateOfBirth: "01/01/1990", measurementSystem: "METRIC", foodAllergies: [], foodIntolerances: [], foodExclusions: [], dislikedFoods: [], declaredConditions: [], physicalReadinessFlags: [], emergencySignals: [] })` fails.
- `rejects an unknown emergency signal` — asserts that `onboardingHealthProfileSchema.safeParse({ dateOfBirth: "1990-01-01", measurementSystem: "METRIC", foodAllergies: [], foodIntolerances: [], foodExclusions: [], dislikedFoods: [], declaredConditions: [], physicalReadinessFlags: [], emergencySignals: ["something_else"] })` fails.

**Notes for the implementer:**

- `packages/types` carries no test script, so this task is verified with `pnpm --filter @aivo/types check-types` and by the type check of the packages that consume it. Do not add a test script to `packages/types`.
- Follow the style of `packages/types/src/onboarding.ts`: a header comment that explains that the API owns the safety state and the clients only render it, then the types with their own doc comments.
- The `OnboardingProfile` of the wire keeps the sensitive health fields **out**: the health answers travel in their own request body, so a `PUT /onboarding` never carries a condition, an allergy or a pregnancy status. This is the "separate stores" rule of §16 applied to the contract.
- The `OnboardingProfile` keeps the fields that are not sensitive health data: the goal, the measurements, the activity, the schedule, the food preferences and the budget.
- `onboardingHealthProfileSchema` requires `dateOfBirth` and `measurementSystem` because the age gate and the unit system are the two answers the health store always holds. Every other field has a default of an empty array or is optional.

---

## Task 3: The storage of the sensitive answers (API migration and repository)

**Files:**
- Create: `apps/api/migrations/0011_aivo_onboarding_safety.sql`
- Modify: `apps/api/src/db/types.ts`
- Create: `apps/api/src/db/repositories/onboarding-safety.repository.ts`
- Modify: `apps/api/test/fakes/memory.ts`

**Interfaces:**
- Consumes: `OnboardingHealthProfile`, `OnboardingGoalProfile`, `OnboardingSafetyProfile` from `@aivo/types`.
- Produces in `apps/api/src/db/types.ts`:
  - `OnboardingHealthProfileRow = { userId: string; data: OnboardingHealthProfile; createdAt: string; updatedAt: string }`
  - `OnboardingGoalProfileRow = { userId: string; data: OnboardingGoalProfile; createdAt: string; updatedAt: string }`
  - `OnboardingSafetyProfileRow = { userId: string; mode: RecommendationMode; riskFlags: RiskFlag[]; warnings: SafetyWarning[]; emergency: number; assessmentVersion: string; assessment: OnboardingSafetyProfile; createdAt: string; updatedAt: string }`  - `OnboardingCompletionRow = { userId: string; profileVersion: string; safetyPolicyVersion: string; assessmentVersion: string; completedAt: string }`
  - `interface OnboardingSafetyRepository` with exactly these methods:
    - `findHealthProfile(userId: string): Promise<OnboardingHealthProfileRow | null>`
    - `saveHealthProfile(input: { userId: string; data: OnboardingHealthProfile; now: string }): Promise<OnboardingHealthProfileRow>`
    - `findGoalProfile(userId: string): Promise<OnboardingGoalProfileRow | null>`
    - `saveGoalProfile(input: { userId: string; data: OnboardingGoalProfile; now: string }): Promise<OnboardingGoalProfileRow>`
    - `findSafetyProfile(userId: string): Promise<OnboardingSafetyProfileRow | null>`
    - `saveSafetyProfile(input: { userId: string; assessment: OnboardingSafetyProfile; now: string }): Promise<OnboardingSafetyProfileRow>`
    - `findCompletion(userId: string): Promise<OnboardingCompletionRow | null>`
    - `saveCompletion(input: { userId: string; profileVersion: string; safetyPolicyVersion: string; assessmentVersion: string; now: string }): Promise<OnboardingCompletionRow>`
- Produces `createD1OnboardingSafetyRepository(db: D1Database): OnboardingSafetyRepository` in `apps/api/src/db/repositories/onboarding-safety.repository.ts`.

**Migration content** (`0011_aivo_onboarding_safety.sql`):

- `onboarding_health_profile` with `user_id` (references `auth_user` with `on delete cascade`), `data` (the JSON of the health answers), `created_at`, `updated_at`. Primary key on `user_id`.
- `onboarding_goal_profile` with the same shape.
- `onboarding_safety_profile` with `user_id`, `mode`, `risk_flags` (the JSON array), `warnings` (the JSON array), `emergency` (an integer), `assessment_version`, `assessment` (the JSON of the whole assessment), `created_at`, `updated_at`. Primary key on `user_id`.
- `onboarding_completion` with `user_id`, `profile_version`, `safety_policy_version`, `assessment_version`, `completed_at`. Primary key on `user_id`.
- The index `onboarding_safety_profile_mode_idx` on `(mode)`, so an operator can find the blocked users.

**Notes for the implementer:**

- The health answers are stored in their own table and never in the `data` column of `onboarding_profile`. That separation is the rule of §16: "Do not place all sensitive fields in one unrestricted profile table."
- The JSON columns store the exact shape of the shared types, so the repository never invents a mapping. The repository parses the JSON defensively and returns `null` for a row whose JSON is unreadable, so a corrupted row never breaks the API.
- `apps/api/test/fakes/memory.ts` gains `createMemoryOnboardingSafetyRepository()` with the same shape as `createMemoryOnboardingRepository()`: it keeps the rows in a `Map`, it returns the existing plan-like row instead of inserting a second one, and it exposes the counters the tests assert on.
- The `emergency` column is an integer, like the `dismissed` column of `onboarding_profile`, so the D1 boolean convention of the repository stays consistent.

---

## Task 4: The safety service of the API

**Files:**
- Create: `apps/api/src/features/onboarding/safety.service.ts`
- Create: `apps/api/src/features/onboarding/safety.service.test.ts`
- Modify: `apps/api/src/features/onboarding/onboarding.errors.ts`

**Interfaces:**
- Consumes: `assessSafety`, `targetDateRange` and the types from `@aivo/onboarding-safety`; the `OnboardingSafetyRepository` of Task 3.
- Produces the class `SafetyService`:
  - `constructor(ctx: { repository: OnboardingSafetyRepository; now: () => Date })`
  - `assess(answers: SafetyAnswers, today?: Date): SafetyAssessment` — a thin wrapper over `assessSafety` that also attaches the `assessmentVersion`. It is pure and never touches the repository.
  - `async persist(userId: string, assessment: SafetyAssessment, now: Date): Promise<void>` — writes the assessment through the repository.
  - `async readAssessment(userId: string): Promise<OnboardingSafetyProfile | null>` — reads the stored assessment.
  - `async saveHealthProfile(userId: string, data: OnboardingHealthProfile): Promise<void>`
  - `async saveGoalProfile(userId: string, data: OnboardingGoalProfile): Promise<void>`
  - `async readHealthProfile(userId: string): Promise<OnboardingHealthProfile | null>`
  - `async readGoalProfile(userId: string): Promise<OnboardingGoalProfile | null>`
  - `async recordCompletion(userId: string, assessmentVersion: string): Promise<void>`
  - `async readCompletion(userId: string): Promise<OnboardingCompletionRecord | null>`
- New error codes in `apps/api/src/features/onboarding/onboarding.errors.ts`:
  - `ONBOARDING_AGE_RESTRICTED` (status 403) — the user is below the minimum age.
  - `ONBOARDING_BLOCKED` (status 403) — the safety assessment blocks the recommendation.
  - `ONBOARDING_CONSENT_REQUIRED` (status 403) — the consent that covers the sensitive processing is missing or withdrawn.
  - The codes are added to `OnboardingErrorCode` in `packages/types/src/onboarding.ts`.

**Tests** (`apps/api/src/features/onboarding/safety.service.test.ts`):

- `computes an assessment from the answers` — asserts that `assess` with the answers of a user with a severe peanut allergy returns the flag `SEVERE_ALLERGY`.
- `stores the assessment with its version` — asserts that `persist` writes the mode, the flags and the `assessmentVersion` through the repository.
- `reads back a stored assessment` — asserts that `readAssessment` returns the assessment that `persist` wrote.
- `returns null when no assessment was stored` — asserts that `readAssessment` of an unknown user is `null`.
- `stores the health answers separately from the general profile` — asserts that `saveHealthProfile` writes only to the health repository and never to the general onboarding repository.
- `records the completion with the policy version` — asserts that `recordCompletion` writes the `assessmentVersion` and a `completedAt`.
- `never stores a sensitive value in a log` — asserts that the service never calls a logger. The test asserts that the service has no logging dependency at all, by checking that the module does not import a logger.

**Notes for the implementer:**

- The service is the **only** place that turns answers into a stored assessment. The API route and the plan service both read the assessment through the service, so the policy can never be applied twice with different inputs.
- The service never logs. The health answers are sensitive data and §15 of legal.md forbids them in the logs. The absence of a logger is deliberate: there is no way to leak what was never given a place to go.

---

## Task 5: The plan service respects the safety assessment

**Files:**
- Modify: `apps/api/src/features/onboarding/plan.service.ts`
- Modify: `apps/api/src/features/onboarding/plan.service.test.ts`

**Interfaces:**
- Consumes: `RecommendationMode`, `SafetyAssessment` from `@aivo/onboarding-safety`.
- Produces:
  - `PlanService.generate(profile: OnboardingProfile, generatedAt: Date, assessment?: SafetyAssessment): InitialPlan` — the third parameter is optional. When it is absent, the behavior is exactly the behavior of today, so the existing tests keep passing.
  - `PlanService.generateRestricted(profile: OnboardingProfile, generatedAt: Date): InitialPlan` — a plan without a calorie deficit and without a fasting target.
  - `InitialPlan` gains the optional fields `recommendationMode?: RecommendationMode` and `riskFlags?: RiskFlag[]`.
  - `PlanSummary` gains the optional fields `recommendationMode?: RecommendationMode` and `riskFlags?: RiskFlag[]`.

**Tests** (add to `apps/api/src/features/onboarding/plan.service.test.ts`):

- `raises the calorie floor of a woman` — asserts that a profile of a woman of 28 years, 160 cm and 55 kg with the goal `LOSE_FAT` produces a `dailyCalories` of at least `1200`.
- `raises the calorie floor of a man` — asserts that the same profile with the physiological profile `MALE` produces a `dailyCalories` of at least `1500`.
- `produces no deficit in a restricted mode` — asserts that `generate` with an assessment of the mode `restricted` produces a `dailyCalories` that is **greater than or equal to** the maintenance estimate, and never below the floor.
- `keeps the normal targets without an assessment` — asserts that `generate` without the third parameter produces the same result as before, so the existing behavior is unchanged.
- `carries the mode and the flags into the plan` — asserts that the plan of a restricted assessment carries `recommendationMode: "restricted"` and the flags of the assessment.

**Notes for the implementer:**

- The energy model of `plan.service.ts` currently uses `physiologicalProfile` (`FEMALE` | `MALE`) and `age`. The new profile carries `sexAtBirth` and `dateOfBirth` in the health store. The plan service keeps reading `physiologicalProfile` for the calculation and the **floor** comes from `calorieFloorFor`, which maps `FEMALE` → `female` and `MALE` → `male`. The `physiologicalProfile` of the wire stays for the calculation; the floor is applied through the safety policy, so the two never drift apart.
- The floor is applied as `Math.max(floor, calories)` **after** the goal adjustment, so a goal can never push the target below the floor.
- The restricted mode sets the goal adjustment of `LOSE_FAT` to `0` and adds no fasting rule. It is a *neutral* plan: the user still gets a training plan and a movement goal.
- The `professional_review` mode is not blocked by the plan service: the plan is produced, but the assessment that carries the flags travels with it, so the clients can show the professional-review notice.

---

## Task 6: The API routes of the safety profile

**Files:**
- Modify: `apps/api/src/features/onboarding/onboarding.routes.ts`
- Modify: `apps/api/src/features/onboarding/onboarding.routes.test.ts`
- Modify: `apps/api/src/features/onboarding/onboarding.service.ts`
- Modify: `apps/api/src/features/onboarding/onboarding.service.test.ts`

**Interfaces:**
- Consumes: the `SafetyService` of Task 4, the `OnboardingSafetyRepository` of Task 3, the shared schemas of Task 2.
- Produces in `OnboardingRoutesOptions`:
  - `safetyRepository: OnboardingSafetyRepository`
  - `consentGate?: ConsentGate` — the optional dependency of the legal plan:
    ```ts
    export type ConsentGate = {
      requireHealthConsent(userId: string): Promise<void>;
    };
    ```
    The gate throws an error with the code `PRIVACY_CONSENT_REQUIRED` when the consent is missing or withdrawn. The onboarding maps it onto `ONBOARDING_CONSENT_REQUIRED`.
- Produces the routes, all declared in the `ONBOARDING_ROUTES` array so the OpenAPI document describes them:
  - `PUT /onboarding/health` — the body is the `OnboardingHealthProfile`; it saves the sensitive answers and returns the computed assessment.
  - `PUT /onboarding/goal` — the body is the `OnboardingGoalProfile`; it saves the goal answers and returns the computed assessment.
  - `GET /onboarding/safety` — the stored assessment of the user, or the assessment computed from the stored answers when nothing was stored yet.
  - The existing `GET /onboarding` gains the field `safety: OnboardingSafetyProfile | null` in its response.
  - The existing `PUT /onboarding` response gains the same field.
  - The existing `POST /onboarding/complete` response gains the same field, and the completion is refused when the mode is `blocked` (code `ONBOARDING_BLOCKED`, status 403) or when the age is below the minimum (code `ONBOARDING_AGE_RESTRICTED`, status 403).

**Tests** (add to `apps/api/src/features/onboarding/onboarding.routes.test.ts`):

- `rejects a health profile without a credential` — asserts that `PUT /onboarding/health` without a session answers `401`.
- `stores the health answers and returns the assessment` — asserts that `PUT /onboarding/health` with a severe peanut allergy answers `200` and that the body carries the flag `SEVERE_ALLERGY`.
- `rejects a malformed health profile` — asserts that `PUT /onboarding/health` with an unknown allergen answers `400` with the code `INVALID_REQUEST`.
- `never lets one user read another user's assessment` — asserts that `GET /onboarding/safety` of a second user does not carry the flags of the first user.
- `ignores the risk flags of the client` — asserts that `PUT /onboarding` with a body that carries `riskFlags: []` and `recommendationMode: "standard"` for a user whose answers raise `SEVERE_ALLERGY` still returns the flag `SEVERE_ALLERGY`.
- `refuses the completion of a user below the minimum age` — asserts that `POST /onboarding/complete` for a user whose `dateOfBirth` makes them 16 answers `403` with the code `ONBOARDING_AGE_RESTRICTED`.
- `refuses the completion of a blocked user` — asserts that `POST /onboarding/complete` for a user with a red-flag physical readiness answer answers `403` with the code `ONBOARDING_BLOCKED`.
- `completes the onboarding of a restricted user` — asserts that `POST /onboarding/complete` for a user with a pregnancy answers `200` and that the plan carries `recommendationMode: "restricted"`.
- `refuses the completion when the consent gate refuses` — asserts that a `consentGate` whose `requireHealthConsent` rejects makes the completion answer `403` with the code `ONBOARDING_CONSENT_REQUIRED`.
- `completes the onboarding without the consent gate` — asserts that the completion succeeds when no `consentGate` is given.
- `records the completion record` — asserts that after a successful completion the stored completion carries the `assessmentVersion` and a `completedAt`.

**Notes for the implementer:**

- The routes stay thin: they validate, they call the service, they map the result. Every sensitive answer is validated by the shared zod schema before it reaches the service.
- The recomputation of the assessment happens **on every write and on every read**. The stored assessment is never trusted as the source of truth, because the stored answers are the source of truth and the policy may change. §13.4.
- The age gate is applied from the `dateOfBirth` of the health profile, never from a client-supplied age. The `age` field of the general profile stays for the energy model, but the gate uses the date of birth.
- The completion order is: validate → read the answers → recompute the assessment → check the age → check the consent gate → check the mode → generate the plan → persist the plan → persist the completion record → mark the onboarding as completed. The `onboardingCompleted` flag is set **after** every other write succeeded, exactly like today.
- The consent gate is optional and its absence never blocks a user. When it is present and it refuses, the route maps the refusal onto `ONBOARDING_CONSENT_REQUIRED` with the status `403`.

---

## Task 7: The warning and disclaimer copy (`packages/i18n` and `packages/onboarding-content`)

**Files:**
- Create: `packages/i18n/src/dictionaries/onboarding-safety.ts`
- Modify: `packages/i18n/src/dictionaries/index.ts`
- Create: `packages/onboarding-content/src/safety.ts`
- Create: `packages/onboarding-content/src/safety.test.ts`
- Modify: `packages/onboarding-content/src/index.ts`

**Interfaces:**
- Consumes: the warning codes of Task 1.
- Produces in `packages/i18n/src/dictionaries/onboarding-safety.ts` — the `onboardingSafety` dictionary with the `vi` and the `en` shapes:
  - `onboardingSafety.ageRestrictedTitle`, `onboardingSafety.ageRestrictedBody`, `onboardingSafety.ageRestrictedSupport`
  - `onboardingSafety.safetyNoticeTitle`, `onboardingSafety.safetyNoticeBody`
  - `onboardingSafety.scopeCheckboxLabel`
  - `onboardingSafety.whyWeAsk`, `onboardingSafety.acknowledgeAllergy`, `onboardingSafety.acknowledgePregnancy`, `onboardingSafety.acknowledgeEatingDisorder`, `onboardingSafety.acknowledgePhysicalReadiness`
  - `onboardingSafety.restrictedTitle`, `onboardingSafety.restrictedBody`, `onboardingSafety.professionalReviewTitle`, `onboardingSafety.professionalReviewBody`, `onboardingSafety.blockedTitle`, `onboardingSafety.blockedBody`
  - `onboardingSafety.emergencyTitle`, `onboardingSafety.emergencyBody`, `onboardingSafety.emergencyCall115`, `onboardingSafety.emergencyContactSomeone`, `onboardingSafety.emergencyStopFlow`
  - `onboardingSafety.disclaimerMeal`, `onboardingSafety.disclaimerWorkout`, `onboardingSafety.disclaimerAiChat`, `onboardingSafety.disclaimerReport`
  - `onboardingSafety.warning.AGE_UNDER_MINIMUM`, `onboardingSafety.warning.SEVERE_ALLERGY_ACKNOWLEDGED`, `onboardingSafety.warning.ANAPHYLAXIS_HISTORY`, `onboardingSafety.warning.PREGNANCY_RESTRICTED`, `onboardingSafety.warning.BREASTFEEDING_RESTRICTED`, `onboardingSafety.warning.EATING_DISORDER_RESTRICTED`, `onboardingSafety.warning.HIGH_RISK_CONDITION`, `onboardingSafety.warning.MEDICATION_RELEVANCE`, `onboardingSafety.warning.PHYSICAL_READINESS_BLOCKED`, `onboardingSafety.warning.AGGRESSIVE_PACE_ADJUSTED`, `onboardingSafety.warning.TARGET_BELOW_FLOOR`, `onboardingSafety.warning.EXTREME_MEASUREMENT_CONFIRM`, `onboardingSafety.warning.EMERGENCY_SIGNAL`
- Produces in `packages/onboarding-content/src/safety.ts`:
  - `safetyWarnings(locale: Locale): Record<string, string>` — the warning code to its sentence.
  - `safetyModeCopy(locale: Locale): Record<RecommendationMode, { title: string; body: string }>` — the title and the body of each mode.
  - `AGE_RESTRICTED_COPY: Record<Locale, { title: string; body: string }>` — the age-restriction screen copy.
  - `EMERGENCY_COPY: Record<Locale, { title: string; body: string; call115: string; contactSomeone: string; stopFlow: string }>` — the emergency screen copy. It names the emergency number **115** and tells the user to stop the flow. §10.
  - `SAFETY_NOTICE: Record<Locale, { title: string; body: string }>` — the mandatory health and safety notice of §12.1.
  - `MEAL_DISCLAIMER`, `WORKOUT_DISCLAIMER`, `AI_CHAT_DISCLAIMER`, `REPORT_DISCLAIMER` — `Record<Locale, string>`, the mandatory notices of §12.2 to §12.5.
  - `reviewSafetyRows(assessment: SafetyAssessment, locale: Locale): ReviewRow[]` — the rows of the review screen that show the applied restrictions, using the existing `ReviewRow` shape of `packages/onboarding-content/src/answers.ts`.

**Tests** (`packages/onboarding-content/src/safety.test.ts`):

- `has a sentence for every warning code` — asserts that every code of the closed list of Task 1 has an entry in `safetyWarnings("en")` and in `safetyWarnings("vi")`, and that no sentence is empty.
- `has a title and a body for every mode` — asserts that `safetyModeCopy("en")` carries the four modes and that every title and body is non-empty.
- `carries the same keys in both languages` — asserts that `Object.keys(safetyWarnings("vi"))` equals `Object.keys(safetyWarnings("en"))`, and the same for `safetyModeCopy`.
- `never promises a medical outcome` — asserts that the joined text of every sentence of the safety copy does not contain `"guaranteed"`, `"chắc chắn"`, `"cure"` or `"chữa khỏi"`.
- `names the emergency number of Vietnam` — asserts that `EMERGENCY_COPY.vi.call115` contains `"115"` and that `EMERGENCY_COPY.en.call115` contains `"115"`.
- `shows the flags of the assessment on the review` — asserts that `reviewSafetyRows` of an assessment with two flags returns two rows whose values name the two flags.

**Notes for the implementer:**

- The emergency copy names **115**, the emergency number of Vietnam, because Vietnam is the launch market. §10 step 3.
- The safety notice is the text of §12.1, translated. It must state that AIVO does not provide a diagnosis, a treatment, a prescription or an emergency service. The test `never promises a medical outcome` pins the wording.
- The disclaimers of §12.2 to §12.5 are short sentences. They live in the shared content package, so the meal screen, the workout screen, the coach screen and the report screen all read the same sentence.
- The dictionary is added to the `vi` and the `en` dictionaries of `packages/i18n/src/dictionaries/index.ts`. The `en` shape is typed as `Record<TranslationKey, string>`, so a missing key is a type error, never a runtime `undefined`.

---

## Task 8: The Web client — the new steps

**Files:**
- Modify: `apps/web/src/features/onboarding/onboarding-flow.tsx`
- Modify: `apps/web/src/features/onboarding/onboarding-flow.test.tsx`
- Create: `apps/web/src/features/onboarding/components/safety-notice.tsx`
- Create: `apps/web/src/features/onboarding/components/age-restricted.tsx`
- Create: `apps/web/src/features/onboarding/components/emergency-screen.tsx`
- Create: `apps/web/src/features/onboarding/components/health-screening.tsx`

**Interfaces:**
- Consumes: the shared copy of Task 7, the API of Task 6, the types of Task 2.
- Produces:
  - The new steps of the flow, rendered by the existing `onboarding-flow.tsx`:
    - `AGE_GATE` — the date of birth, with the age-restriction screen as the fallback.
    - `SAFETY_NOTICE` — the mandatory notice of §12.1 with the acknowledgement checkbox and the links to the terms and the privacy notice.
    - `FOOD_ALLERGIES` — the multi-select of the allergens with the severity and the certainty of each one.
    - `HEALTH_SCREENING` — the conditions, the medication relevance, the pregnancy status, the eating-disorder question and the physical readiness questions.
  - `SafetyNotice` — the notice component with the acknowledgement checkbox and the links.
  - `AgeRestricted` — the age-restriction screen.
  - `EmergencyScreen` — the emergency screen. It replaces the whole flow when the assessment carries `emergency: true`: it shows the emergency guidance, the number **115**, the instruction to contact someone nearby, and a button that leaves the flow. It never offers to continue.
  - `HealthScreening` — the screening component with the "Why we ask" affordance for every sensitive question.
  - `useSafetyProfile()` — a hook in `apps/web/src/features/onboarding/hooks/use-safety-profile.ts` that holds the health profile, the goal profile, the assessment, the loading state and the error.

**Tests** (add to `apps/web/src/features/onboarding/onboarding-flow.test.tsx`):

- `shows the age gate before the goal` — asserts that the first step of the flow asks for the date of birth.
- `shows the age-restriction screen for a minor` — asserts that a date of birth that makes the user 16 renders the age-restriction screen and never the goal step.
- `shows the safety notice before the sensitive answers` — asserts that the safety notice step renders the acknowledgement checkbox and the three links.
- `collects the allergies apart from the preferences` — asserts that the allergy step renders the allergen options and that the nutrition preference step does not carry them.
- `asks why AIVO asks for every sensitive question` — asserts that every sensitive field renders a "Why we ask" affordance.
- `shows the restrictions on the review` — asserts that the review step renders the rows of `reviewSafetyRows` and the warnings of the assessment.
- `shows the emergency screen instead of the flow` — asserts that an assessment with `emergency: true` renders the emergency screen, that it shows the number `115`, and that it never renders the continue button.
- `shows the loading state while the assessment loads` — asserts that the review step renders the loading state and no assessment row before the answer arrives.
- `shows the error state when the assessment fails to load` — asserts that the review step renders the error and never an empty list that looks like a successful answer.

**Notes for the implementer:**

- The Web flow and the Mobile flow ask the same questions in the same words: the copy lives in `packages/onboarding-content` and `packages/i18n`, and only the layout differs.
- The age-restriction screen replaces the whole flow: the user cannot continue, and the screen offers the support route rather than a "skip".
- The allergy step collects the certainty and the severity of each selected allergen, because the severity decides the acknowledgement and the severity is what makes the exclusion urgent.
- Every sensitive question renders a "Why we ask" affordance, because the flow must never press a user to disclose optional health data. §19.
- The clients never send a `riskFlags` or a `recommendationMode` they computed themselves. They read the assessment of the server.

---

## Task 9: The Mobile client — the new steps

**Files:**
- Modify: `apps/mobile/src/features/onboarding/screens/onboarding-screen.tsx`
- Modify: `apps/mobile/src/features/onboarding/hooks/use-onboarding.tsx`
- Create: `apps/mobile/src/features/onboarding/components/safety-notice.tsx`
- Create: `apps/mobile/src/features/onboarding/components/age-restricted.tsx`
- Create: `apps/mobile/src/features/onboarding/components/emergency-screen.tsx`
- Create: `apps/mobile/src/features/onboarding/components/health-screening.tsx`
- Create: `apps/mobile/src/features/onboarding/api.test.ts` (extend the existing file)

**Interfaces:**
- Consumes: the shared copy of Task 7, the API of Task 6.
- Produces:
  - The same four new steps as the Web client, rendered by the existing `onboarding-screen.tsx`.
  - `EmergencyScreen` — the emergency screen of the Mobile app. It uses `Linking.openURL("tel:115")` for the emergency call, so the user reaches the emergency number with one tap, and it never offers to continue the flow.
  - `saveHealthProfile(token, data)`, `saveGoalProfile(token, data)`, `getSafetyAssessment(token)` in `apps/mobile/src/features/onboarding/api.ts`.
  - The `safety` field of the onboarding state in `use-onboarding.tsx`.

**Tests** (add to `apps/mobile/src/features/onboarding/api.test.ts`):

- `sends the health profile to the API` — asserts that `saveHealthProfile` sends the payload to `/onboarding/health` with the bearer token of the session.
- `parses the assessment of the answer` — asserts that `saveHealthProfile` returns the assessment of the response, with its flags.
- `raises an error with the code of the API` — asserts that a `403` with the code `ONBOARDING_AGE_RESTRICTED` raises an error that carries the code.
- `never sends a sensitive value to a log` — asserts that the mobile API client never calls `console.log`.
- `opens the emergency number when the assessment is an emergency` — asserts that the emergency screen calls `Linking.openURL` with `"tel:115"`.

**Notes for the implementer:**

- The Mobile client follows the pattern of `apps/mobile/src/features/billing/api.ts`: an error class that carries the code and a helper that parses the body of the error.
- The screen handles the loading, the empty, the error and the offline states, and it respects the safe areas and the keyboard. §3 (mobile rule), §19.
- The touch targets stay at `MIN_TOUCH_TARGET` and the colors come from `useOnboardingColors`, so the new steps look like the existing ones.

---

## Task 10: The allergy exclusion in the nutrition feature

**Files:**
- Modify: `apps/api/src/features/nutrition/planning/meal-plan.service.ts`
- Modify: `apps/api/src/features/nutrition/planning/meal-plan.service.test.ts`
- Modify: `apps/api/src/features/nutrition/recommendation/recommendation.service.ts`
- Modify: `apps/api/src/features/nutrition/recommendation/recommendation.service.test.ts`

**Interfaces:**
- Consumes: `matchesAllergen` and `FoodAllergy` from `@aivo/onboarding-safety`; the `OnboardingSafetyRepository` of Task 3.
- Produces:
  - `readRestrictions(userId)` in the meal plan service now reads the **health profile** (the real allergies with their severity) instead of the free-text `dietaryRestrictions` of the general profile.
  - `MealPlanService` gains the optional dependency `safetyRepository?: OnboardingSafetyRepository`. When it is absent, the service falls back to the free-text restrictions of today, so a deployment without the feature keeps working.
  - `RecommendationService` gains the same optional dependency.

**Tests** (add to `apps/api/src/features/nutrition/planning/meal-plan.service.test.ts`):

- `excludes a dish that carries a reported allergen` — asserts that a plan for a user with a peanut allergy never contains a dish whose allergens include `peanut`.
- `excludes a dish whose allergens cannot be matched` — asserts that a dish whose allergen list carries a term outside the vocabulary of the reported allergens is still excluded when the reported allergen is `other` with a free-text name — the dish is excluded because it cannot be proven free.
- `keeps the dishes without a reported allergen` — asserts that a dish with no allergens is still offered.
- `works without the safety repository` — asserts that the plan service still produces a plan when the dependency is absent.

**Tests** (add to `apps/api/src/features/nutrition/recommendation/recommendation.service.test.ts`):

- `never recommends a dish that carries a reported allergen` — asserts that the recommendation of a user with a reported allergen never names a dish with that allergen.
- `never describes a dish as allergen-free` — asserts that the wording of the recommendation never contains `"allergen-free"`, `"allergen free"` or the Vietnamese `"không chứa dị ứng"`.

**Notes for the implementer:**

- The exclusion is a **filter**, not a warning: a dish that hits a reported allergen is removed from the candidate list before the optimizer ranks anything. §13.4 step 3.
- When the allergen of the user is `other` with a free-text name, the dish is excluded unless the dish carries **no** allergen at all. An unknown allergen against a dish with a declared allergen is an uncertain match, and an uncertain match is an exclusion. §9 ONB-16: "Recipes and restaurant suggestions must be blocked if allergen matching is uncertain."
- The wording of the recommendation never says that a dish is "allergen-free". The existing free-text `dietaryRestrictions` of the general profile are treated as a **preference**, not as an allergy: they are passed to the optimizer as a dietary tag, never as an allergen. This is the separation of §8 ONB-15 and ONB-16.

---

## Task 11: The mandatory disclaimers on the product surfaces

**Files:**
- Modify: `apps/mobile/src/features/nutrition/components/meal-recommendation-panel.tsx`
- Modify: `apps/mobile/src/features/coach/screens/coach-chat-screen.tsx`
- Modify: `apps/mobile/src/features/plan/components/goal-of-day.tsx`
- Modify: `apps/web/src/features/nutrition/recommendations-screen.tsx`
- Modify: `apps/web/src/features/nutrition/meal-plan-screen.tsx`
- Modify: `apps/web/src/features/coach/coach-dashboard.tsx`
- Modify: `apps/api/src/features/weekly-report/weekly-report.email.ts`
- Create: `packages/ui/src/disclaimer-note.tsx`
- Create: `packages/ui/src/disclaimer-note.test.tsx`
- Modify: `packages/ui/src/index.ts`
- Create: `apps/mobile/src/components/disclaimer-note.tsx`

**Interfaces:**
- Consumes: `MEAL_DISCLAIMER`, `WORKOUT_DISCLAIMER`, `AI_CHAT_DISCLAIMER`, `REPORT_DISCLAIMER` from `@aivo/onboarding-content` (Task 7).
- Produces:
  - `DisclaimerNote` in `packages/ui/src/disclaimer-note.tsx` — the shared Web primitive that renders a disclaimer. It accepts a `text: string` and a `tone?: "muted" | "warning"`.
  - The Mobile equivalents live in `apps/mobile/src/components/disclaimer-note.tsx`, following the existing pattern of the Mobile counterparts of the Web primitives (`panel.tsx`, `empty-state.tsx`, `error-state.tsx`).
  - The meal recommendation panel renders the meal disclaimer **next to every recommended meal**, not only during the onboarding. §12.2.
  - The workout screen renders the workout disclaimer next to the session plan. §12.3.
  - The coach chat renders the AI chat disclaimer on the first answer of a conversation. §12.4.
  - The weekly report email carries the report disclaimer in the footer. §12.5.

**Tests** (`packages/ui/src/disclaimer-note.test.tsx`):

- `renders the text of the disclaimer` — asserts that the component renders the text it receives.
- `exposes the disclaimer to a screen reader` — asserts that the rendered element carries the accessible role `note` and the text.

**Notes for the implementer:**

- The disclaimer is a **notice**, never a modal and never a blocker. It is visible without a scroll and it does not stop the user from using the feature. §12.
- The copy lives in `packages/onboarding-content`, so the Mobile client, the Web client and the email render the same sentence.
- The report disclaimer goes into the footer of the email next to the existing footer line of `weekly-report.email.ts`. The subject line of the report never changes: it never carries a sensitive detail. §15.4.

---

## Task 12: The missions engine respects the safety assessment

**Files:**
- Modify: `packages/analytics/src/missions.ts`
- Modify: `packages/analytics/src/missions.test.ts`
- Modify: `apps/api/src/features/missions/missions.service.ts`
- Modify: `apps/api/src/features/missions/missions.routes.test.ts`

**Interfaces:**
- Consumes: `RecommendationMode` from `@aivo/onboarding-safety`; the `OnboardingSafetyRepository` of Task 3.
- Produces:
  - `MissionGenerationInput` gains the optional field `recommendationMode?: RecommendationMode`.
  - `generateMissions(input: MissionGenerationInput)` skips the `CALORIE_TARGET` mission and the `RECORD_WEIGHT` mission when the mode is `restricted`. It never produces a mission whose target is a calorie deficit, and it never asks a user in a restricted mode to weigh themselves on a schedule.
  - The streak engine is unaffected: a user in a restricted mode still keeps a streak, because the streak rewards consistency and never a deficit. §9 ONB-22.
  - `MissionsService` reads the assessment of the user through the `OnboardingSafetyRepository` and passes the mode into `generateMissions`. The dependency is optional, so a deployment without the feature keeps the behavior of today.

**Tests** (add to `packages/analytics/src/missions.test.ts`):

- `produces no calorie mission in a restricted mode` — asserts that `generateMissions` with `recommendationMode: "restricted"` returns no mission whose kind is `CALORIE_TARGET`.
- `produces no weigh-in mission in a restricted mode` — asserts that the same call returns no mission whose kind is `RECORD_WEIGHT`.
- `produces the calorie mission in a standard mode` — asserts that `generateMissions` without the mode still returns the `CALORIE_TARGET` mission, so the existing behavior is unchanged.
- `keeps the neutral habits in a restricted mode` — asserts that the same call still returns the `MORNING_CHECK_IN` and the `STEPS` missions.
- `keeps the streak in a restricted mode` — asserts that `settleDay` is not affected by the mode: a day that reached the daily goal still grows the streak.

**Tests** (add to `apps/api/src/features/missions/missions.routes.test.ts`):

- `never asks a restricted user to reach a calorie deficit` — asserts that the missions of a user whose assessment is `restricted` carry no calorie-target mission.

**Notes for the implementer:**

- The rule is precise: the `CALORIE_TARGET` mission and the `RECORD_WEIGHT` mission are disabled in a restricted mode. The step mission, the water mission, the workout mission, the mobility mission and the logging mission are all kept: they are neutral habits, and removing them would take away the part of the product that helps the user.
- The disabled mission is **omitted**, never rendered with a target of zero. A mission with a target of zero is a mission that is always complete, and an always-complete mission is a broken mission.
- The `isComplete` rule of the calorie mission is never relaxed. The mission is either present with its real target or absent.
- The `RECORD_WEIGHT` mission is disabled because a weigh-in schedule is a form of weight surveillance, and ONB-22 disables the gamification of a weight change. The `PROTEIN_TARGET` mission is **kept**: a protein target is a neutral habit and it is not a deficit.

**Notes for the implementer:**
- The engine is in `packages/analytics`, which is the deterministic engine of the product. The mode is an **input** of the engine, never a decision of the engine: the engine never reads the database and never decides that a user is restricted. The API resolves the mode and passes it in.

---

## Task 13: The documents of the release gate

**Files:**
- Create: `docs/onboarding/NUTRITION_SAFETY_POLICY.md`
- Create: `docs/onboarding/ALLERGY_AND_CROSS_CONTACT_POLICY.md`
- Create: `docs/onboarding/WORKOUT_RED_FLAG_POLICY.md`
- Create: `docs/onboarding/EMERGENCY_ESCALATION_POLICY_VN.md`
- Create: `docs/features/onboarding-requirements-implementation.md`
- Modify: `AGENTS.md`

**Interfaces:**
- Consumes: everything the previous tasks built.
- Produces:
  - `docs/onboarding/NUTRITION_SAFETY_POLICY.md` — the calorie floors, the maximum rate of weight change and the date-range rule, with a field for the signature of the qualified dietitian.
  - `docs/onboarding/ALLERGY_AND_CROSS_CONTACT_POLICY.md` — the allergen vocabulary, the uncertain-match rule and the wording rules.
  - `docs/onboarding/WORKOUT_RED_FLAG_POLICY.md` — the red flags, the mode they produce and the professional-review rule.
  - `docs/onboarding/EMERGENCY_ESCALATION_POLICY_VN.md` — the emergency signals, the routing and the emergency number 115.
  - `docs/features/onboarding-requirements-implementation.md` — the implementation note of the feature: the header with the specification, the plan and the status, then the sections "What was built", the layers table, the rule that shapes everything, the data model, the endpoints, the clients, the deviations and the deferred items.
  - `AGENTS.md` gains a line in the table of the specifications: `| onboarding-requirements.md | Implemented (Phase 1) |` and a numbered section that describes the onboarding safety architecture the way the other sections describe their feature: the ownership of the safety engine, the separation of the sensitive answers, the age gate, the allergy exclusion and the consent gate.

**Notes for the implementer:**

- The implementation note follows the shape of `docs/features/subscription-implementation.md`.
- The deviations section names every item of the "Deferred to Phase 2" of this plan, with the section of the specification it comes from.
- The four policy documents are the human-readable copy of the deterministic policy of the engine. A reviewer, a dietitian and a lawyer read them. They must carry a "pending professional review" marker, because §20 requires the sign-off before production.

---

## Task 14: The verification

**Files:**
- No file. This task runs the checks.

**Interfaces:**
- Consumes: everything.
- Produces: a green verification.

**Steps:**

- [ ] **Step 1: Install the new workspace package**

Run: `pnpm install`
Expected: the lockfile gains `@aivo/onboarding-safety` and the install succeeds.

- [ ] **Step 2: Run the type check**

Run: `pnpm check-types`
Expected: every package and every app reports no error.

- [ ] **Step 3: Run the lint**

Run: `pnpm lint`
Expected: every package and every app reports no warning.

- [ ] **Step 4: Run the tests**

Run: `pnpm test`
Expected: every suite passes, including the new suites of the safety package, the validation, the safety service, the onboarding routes, the plan service, the missions engine, the nutrition plan service, the recommendation service and the shared disclaimer primitive.

- [ ] **Step 5: Apply the migration locally**

Run: `pnpm --filter api db:migrate:local`
Expected: the migration `0011_aivo_onboarding_safety.sql` applies without error.

- [ ] **Step 6: Verify the age gate end to end**

Run the API locally, sign in, save a date of birth that makes the user 16, and call `POST /onboarding/complete`.
Expected: the answer is `403` with the code `ONBOARDING_AGE_RESTRICTED`.

- [ ] **Step 7: Verify the allergy exclusion end to end**

Save a reported peanut allergy, then request a meal plan.
Expected: no suggested dish carries `peanut`, and the wording never contains "allergen-free".

- [ ] **Step 8: Verify the restricted mode end to end**

Save a history of an eating disorder, complete the onboarding, then read the missions of the day.
Expected: no mission carries the kind `CALORIE_TARGET` and no mission carries the kind `RECORD_WEIGHT`, and the streak still grows on a successful day.

- [ ] **Step 9: Verify the client flow on a small screen**

Run the mobile app on a small device and on a wide phone, and the Web flow in a narrow viewport.
Expected: the age gate, the safety notice, the allergy step and the screening step are usable on every size, the touch targets stay at 44 points and the keyboard never covers the continue action.

- [ ] **Step 10: Review the diff**

Run: `git diff --stat && git status --short`
Expected: no file is left over, no debug code remains, no secret appears in the diff and no sensitive answer appears in a log line.
