> [AIVO Nutrition Feature](README.md) · Part 8 of 8 · [← Previous](07-analytics.md)

# 87. Out of Scope

Initial Nutrition feature excludes:

```text
medical nutrition therapy

diagnosis

supplement prescribing

disease-specific diet management

eating-disorder treatment

automatic purchasing

restaurant ordering

grocery delivery

fully autonomous diet changes
```

---

# 88. Acceptance Criteria

## Scan

- [ ] User can capture a food photo.
- [ ] User can choose a photo from the gallery.
- [ ] Image is processed server-side.
- [ ] Vision AI returns structured food candidates.
- [ ] Invalid AI output is rejected safely.
- [ ] Food items are displayed for confirmation.
- [ ] Portion estimates are clearly labelled as estimates.
- [ ] User can edit portions.
- [ ] User can remove incorrect foods.
- [ ] User can add missing foods.
- [ ] User confirms before diary logging.
- [ ] Low-confidence analysis can fail gracefully.
- [ ] Raw OTP/session/etc. credentials never enter AI prompts.

## Nutrition

- [ ] Confirmed foods resolve to nutrition information.
- [ ] Meal totals are deterministic.
- [ ] Daily totals are calculated correctly.
- [ ] Nutrition source/provenance is stored.
- [ ] Editing a meal updates daily totals.
- [ ] Deleting a meal updates daily totals.

## Recommendations

- [ ] Recommendations consider remaining daily target.
- [ ] Recommendations consider primary goal.
- [ ] Budget can constrain results.
- [ ] Time can constrain results.
- [ ] Dietary restrictions are hard constraints.
- [ ] User preferences influence ranking.
- [ ] Recommendation provides a short reason.
- [ ] Price is labelled estimated unless backed by current price data.
- [ ] Nutrition values are not invented by the LLM when structured sources exist.

## Meal Planning

- [ ] User can create a daily meal plan.
- [ ] User can create a weekly meal plan.
- [ ] Meal planning uses existing nutrition targets.
- [ ] User can set a budget.
- [ ] User can set available cooking time.
- [ ] Meal plan respects dietary restrictions.
- [ ] Daily nutrition totals are calculated deterministically.
- [ ] Budget totals are calculated from available price data.
- [ ] User can replace a meal.
- [ ] Replacement continues to respect hard constraints.
- [ ] Planned meal can be marked as actually eaten.
- [ ] User can log a different actual meal.

## AI

- [ ] AI provider is abstracted from domain logic.
- [ ] Model IDs are centrally configured.
- [ ] AI output is schema validated.
- [ ] Fallback behavior exists.
- [ ] Cost/usage can be measured.
- [ ] Model and version are observable.
- [ ] Duplicate scan requests do not unnecessarily duplicate inference.
- [ ] Production model is chosen through benchmark evidence.

## Privacy

- [ ] Food images are private.
- [ ] Image ownership is verified.
- [ ] Unnecessary EXIF metadata is removed.
- [ ] Raw images are not written to generic logs.
- [ ] Image retention behavior is defined.
- [ ] Sensitive profile data is minimized in AI requests.

---

# 89. Implementation Workflow

Follow:

```text
AGENTS.md
```

For Nutrition UI:

```text
frontend-design
```

For feature planning:

```text
writing-plans
```

For implementation:

```text
test-driven-development
→ executing-plans
```

For model/API documentation:

```text
Context7
Cloudflare MCP
```

For Web verification:

```text
Playwright
Chrome DevTools
```

Before completion:

```text
verification-before-completion
requesting-code-review
```

The implementation agent must verify the current Cloudflare Workers AI model catalog and pricing before selecting production AI models.

---

# 90. Definition of Done

Nutrition MVP is complete when the following end-to-end flow works:

```text
User takes food photo
      ↓
Food image analyzed
      ↓
Foods identified
      ↓
Portions estimated
      ↓
User reviews/corrects
      ↓
Nutrition calculated
      ↓
Meal added to diary
      ↓
Daily remaining target recalculated
      ↓
AIVO recommends next meal
      ↓
Recommendation fits
goal + nutrition + budget + time
```

and Meal Planning works:

```text
Nutrition Target
+
Preferences
+
Budget
+
Time
      ↓
Meal Planner
      ↓
Daily / Weekly Plan
      ↓
User follows or replaces meal
      ↓
Actual meals update diary
      ↓
Remaining recommendations adapt
```

Do not declare the feature complete until:

- [ ] relevant tests pass;
- [ ] lint passes;
- [ ] typecheck passes;
- [ ] relevant builds pass;
- [ ] food image flow works on supported Mobile platforms;
- [ ] Web flows pass relevant Playwright verification;
- [ ] AI output validation is tested;
- [ ] recommendation hard constraints are tested;
- [ ] privacy requirements are verified;
- [ ] AI cost can be observed;
- [ ] production AI model selection has benchmark evidence;
- [ ] no blocking browser/runtime errors remain;
- [ ] implementation matches this specification.

---

# Appendix A. Implementation Notes (2026-11-12)

This section records the differences between the MVP implementation and the
specification above, and the reasons for those differences. The complete
implementation plan lives in `docs/plans/2026-11-12-nutrition.md`.

## A.1 Architecture Placement

```text
packages/types/src/nutrition.ts          Shared contracts
packages/validation/src/nutrition.ts     Request validation
packages/nutrition-content/              Vietnamese food library, recipes and nutrition math
apps/api/src/features/nutrition/         Domain layer + route layer
apps/web/src/features/nutrition/         Web client
apps/mobile/src/features/nutrition/      Mobile client
```

The dependency direction stays `mobile / web → API → service → repository → D1`.
Clients never compute nutrition values and never decide targets; targets are
owned solely by plan generation, and the nutrition feature is read-only in that
regard.

## A.2 Differences From The Specification

1. **The food library and recipes live in `packages/nutrition-content` instead of
   the database.** Vietnamese local foods and recipes are versioned static data,
   while the database only stores user-generated data (scans, meals, plans,
   preferences).
2. **The MVP does not introduce R2.** Images are submitted directly to the API as
   multipart payloads; after inference only the content hash and the analysis
   result are kept, never the image bytes. The client strips EXIF data, resizes
   and compresses before uploading.
3. **Recommendation explanation copy is deterministic and does not call an LLM.**
   The reasons are generated from the constraints that were hit.
4. **The vision model is resolved by the AI router**, so the nutrition names no
   model. The identifiers live in `apps/api/src/features/ai/ai-models.config.ts`
   and the manual override in the `AI_MODEL_VISION_<N>` bindings.
5. **All price data is `CURATED_ESTIMATE`**, and the UI always labels it as an
   estimate.
6. **The scan route is `POST /nutrition/scans`**, symmetric with
   `GET /nutrition/scans/:id`.
7. **Nutrition is a standalone route group on Mobile** and does not occupy a
   bottom tab; the bottom navigation placement is deferred to a broader
   navigation architecture decision.
8. **Not implemented**: Saved Meals, Recent Foods, preference learning, adaptive
   plans, AI caching and model evaluation. The MVP delivers the main flow:
   scan → confirm → record → compare → recommend → plan.
9. **Scan candidates carry a `foodId` back to the confirmation step.** The AI is
   only responsible for identifying the food and estimating the portion; at
   confirmation time the client sends back the `foodId` resolved by the server
   unchanged, and the server looks the value up in `@aivo/nutrition-content`. This
   guarantees the confirmed meal nutrition is not 0 while the client still does
   not participate in nutrition computation. The database adds a `food_id` column
   to `nutrition_scan_candidate`.

## A.3 Error Codes

```text
INVALID_REQUEST
NUTRITION_SCAN_FAILED
NUTRITION_IMAGE_TOO_LARGE
NUTRITION_IMAGE_UNSUPPORTED
NUTRITION_SCAN_NOT_FOUND
NUTRITION_MEAL_NOT_FOUND
NUTRITION_PLAN_NOT_FOUND
NUTRITION_PLAN_INFEASIBLE
NUTRITION_NO_TARGET
NUTRITION_INTERNAL_ERROR
```

`NUTRITION_NO_TARGET` (409) means the user does not have a plan with a nutrition
target yet. The client should guide the user through onboarding instead of
treating it as a crash.

## A.4 Acceptance Status

- [x] relevant tests pass;
- [x] lint passes;
- [x] typecheck passes;
- [x] relevant builds pass;
- [ ] food image flow works on supported Mobile platforms (requires verification on a real device or simulator);
- [x] Web flows pass relevant Playwright verification;
- [x] AI output validation is tested;
- [x] recommendation hard constraints are tested;
- [x] privacy requirements are verified;
- [x] AI cost can be observed;
- [ ] production AI model selection has benchmark evidence (requires benchmarking with real images);
- [x] no blocking browser/runtime errors remain;
- [x] implementation matches this specification (apart from the differences recorded above).

---

[AIVO Nutrition Feature](README.md) · Part 8 of 8 · [← Previous](07-analytics.md)
