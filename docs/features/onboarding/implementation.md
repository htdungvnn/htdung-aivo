# Onboarding — Implementation Notes

> Specification: `docs/features/onboarding/README.md`

## 1. Where it lives

| Part | File |
| --- | --- |
| API | `apps/api/src/features/onboarding/` (`GET`/`PUT /onboarding`, `POST /onboarding/dismiss`, `POST /onboarding/complete`) |
| Required answers | `REQUIRED_PROFILE_FIELDS` and `missingRequiredFields` of `packages/validation/src/onboarding.ts` |
| Shared flow | `packages/onboarding-content/src/` (steps, copy, reducer, review rows, completion) |
| Web | `apps/web/src/features/onboarding/onboarding-flow.tsx` |
| Mobile | `apps/mobile/src/features/onboarding/` (`hooks/use-onboarding.tsx`, `screens/onboarding-screen.tsx`) |

## 2. The completion (fixed 2026-11-18)

`POST /onboarding/complete` refuses the plan with `ONBOARDING_INCOMPLETE`
while one of `primaryGoal`, `units`, `heightCm`, `weightKg`, `activityLevel`,
`trainingExperience` or `workoutDaysPerWeek` is missing.

**The bug.** The basic profile step showed the metric units as selected
(`draft.units ?? "METRIC"`) but only saved `units` when the user tapped an
option. A user who kept the shown choice never sent `units`, and the review
showed "186 cm · 86 kg" from the same fallback. The last step then failed
with "Bạn chưa hoàn tất thiết lập.", which named nothing. Both clients had
it, and no step blocked "Tiếp tục" on a missing answer, so a skipped question
ended the same way.

**The fix** (`packages/onboarding-content/src/completion.ts`, on both
clients):

- `withShownDefaults` saves the answers the screen shows as chosen (today:
  `units: "METRIC"`) with every step. It never overrides a choice and never
  invents another answer.
- Before "Tạo kế hoạch", a draft saved before the fix that still lacks the
  units is saved again with the shown default, then the plan is built. This
  unblocks the users who are already stuck, without asking them to redo a
  step.
- `missingAnswers` applies the rule of the server (`missingRequiredFields`)
  and points every missing answer at the step that asks it. The review lists
  the questions still missing ("AIVO cần thêm câu trả lời cho:"), offers to
  jump to the first one, and keeps "Tạo kế hoạch" disabled until nothing is
  missing. The server stays the authority: the client only says earlier what
  the server would refuse.
- The Mobile explanation label read "Why AIVO asks" in every language; it now
  reads `onboarding.whyAivoAsks` ("Vì sao AIVO hỏi").

Tests: `completion.test.ts` (shared), `onboarding-flow.test.tsx` (Web, the
case of the screenshot), `onboarding-completion.test.ts` (Mobile wiring).

## 3. Required nutrition inputs, step validation and the plan screen (2026-11-19)

**Age and sex are required.** The plan service (Mifflin-St Jeor) returns
`nutrition = null` without `age`, `heightCm`, `weightKg` and
`physiologicalProfile`, and the whole Meals area then reads "Chưa có mục tiêu
dinh dưỡng". `age` and `physiologicalProfile` now belong to
`REQUIRED_PROFILE_FIELDS` (`packages/validation/src/onboarding.ts`), so the
server answers `ONBOARDING_INCOMPLETE` without them, and the review lists the
step that asks them. `REQUIRED_PROFILE_FIELDS_WITH_NUTRITION` stays as an alias.
Only FEMALE and MALE exist, because the model needs nothing else.

**A step needs its required answers.** `isStepComplete` and
`requiredFieldsOfStep` (`packages/onboarding-content/src/completion.ts`) are the
shared rule. "Tiếp tục" is disabled, with the hint `onboarding.stepIncomplete`,
until the step is complete, on Web and on Mobile. Deviation: the session
duration is not required by the server, but the client requires it with the
days on the frequency step.

**Typical values.** An unanswered number field is empty and shows
`TYPICAL_ANSWERS` (30 years, 165 cm, 60 kg) as a placeholder. The first press of
+/- starts from it. The steppers of the height, the current weight and the target weight are built
with `measurementField(kind, system)` of `@aivo/units`, on Web and on Mobile. The
field gives the unit, the bounds and the typical value in the unit of the user
(for example 132 lb), and converts with `toDisplay` / `fromDisplay`. The stored
draft stays in centimeters and kilograms (150 lb is saved as 68.04 kg), so a
change of units re-renders the stored value without changing it. The shared
`TYPICAL_ANSWERS` still drive the "is the step complete" rule.

**Fixing from the review.** The reducer keeps `fixingFromReview`. While it is set,
`continueTarget` leads to the next missing step, then back to REVIEW.

**Plan screen.** It shows the 7-day trial line (`onboarding.trialStarted`), and
the nutrition card when the plan has targets. On Web it now uses
`OnboardingShell` (horizontal padding and the `<main>` landmark).

Tests: `completion.test.ts`, `flow.test.ts`, `onboarding-flow.test.tsx`,
`onboarding-completion.test.ts`, `onboarding.service.test.ts`,
`packages/validation/src/onboarding.test.ts`.

## Editing the body after the onboarding (2026-11-19)

Users who finished the onboarding before age and the physiological profile
were required have a plan without a nutrition target, and the onboarding
sends a finished user back to Home. The settings section "Thông tin cơ thể"
(`/profile/body` on web and mobile, `PROFILE_SECTIONS` id `body`) fixes that.

- `GET` / `PUT /profile/body` (`profile.routes.ts`, `ProfileService.getBody`
  and `updateBody`). The body takes the four inputs of the energy model with
  the onboarding ranges (`profileBodySchema`), always in cm and kg.
- Saving recomputes **only** `initial_plan.nutrition` (and the goal), with
  `PlanService.nutrition`, the same formula as `generate`. The training and
  the steps never change behind the user. The plan keeps its id and creation
  date (`updateInitialPlan`, an `UPDATE` that never creates a plan).
- A user without a plan (unfinished onboarding) only gets the answers saved;
  the onboarding still builds the plan.
- `PUT /profile/preferences` with a new `primaryGoal` now recomputes the
  target too. Before, changing the goal left the calories of the old goal.
- The `/meals` no-target state links to `/profile/body` on both clients.
- Deviation: editing the weight here changes the start weight the dashboard
  reads from the profile. The weight history of `/profile/personal` is
  unchanged.
