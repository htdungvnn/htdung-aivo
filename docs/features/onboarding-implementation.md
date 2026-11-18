# Onboarding — Implementation Notes

> Specification: `docs/features/onboarding.md`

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
