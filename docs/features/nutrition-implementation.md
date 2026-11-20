# Nutrition — Implementation Notes

> Specification: [`nutrition.md`](./nutrition.md). This note was created on
> 2026-11-18 with the rework of the food scan; it documents the scan. The
> diary, the recommendations and the meal plans are not described here yet.

## The food scan

`POST /nutrition/scans` (`apps/api/src/features/nutrition/scan/food-scan.service.ts`).
The data is always read before a model is asked:

```text
photo
  → the same photo hash for the user?          → the stored scan, no model
  → vision model: names + portions only         (NUTRITION.FOOD_IMAGE_RECOGNITION)
  → each name in the curated library?           → AIVO_CURATED nutrition
  → each remaining name in nutrition_food_estimate (shared by every user)?
                                                → the stored AI_ESTIMATED nutrition
  → the names found nowhere, in ONE request     (NUTRITION.FOOD_TEXT_RECOGNITION)
      → plausible answers stored in nutrition_food_estimate for every user
  → the scan waits for the confirmation of the user
```

| Part | Where |
| ---- | ----- |
| Vision (names and portions) | `scan/cloudflare-vision.provider.ts` |
| Curated library match | `food.service.ts` → `resolveCandidate` |
| Estimator of unknown foods | `scan/food-estimate.provider.ts` |
| Shared estimates | `migrations/0013_aivo_food_estimate.sql`, `NutritionRepository.findFoodEstimates` / `saveFoodEstimates` |

The `NUTRITION_SCAN` unit covers the whole scan, the estimate included.

### The estimate of an unknown food

- One request covers every unknown food of the photo (at most 8), with the
  foods as `[n, name, localName]`. The answer is capped at 320 tokens.
- An estimate is kept only when it could describe a real food
  (`isPlausibleEstimate`): no negative value, at most 900 kcal and 100 g of
  macronutrients per 100 g, a serving between 1 g and 1.5 kg, and an energy
  within 25 % (at least 40 kcal) of `4 × protein + 4 × carbohydrates + 9 × fat`.
- The first kept estimate of a name is the one every user reads
  (`ON CONFLICT (name_key) DO NOTHING`). The row holds no user and no photo.
- A portion in grams is kept; a bowl, a plate, a cup or a piece is a number
  of typical servings of the estimate.
- An estimated food is shown as "Ước tính bởi AI" and is never `HIGH`: it is
  at most `NEEDS_REVIEW`, and so is the scan that contains it.
- A failed or implausible estimate leaves the food without nutrition, as
  before, and the scan still succeeds.

## The deviations from the specification

| Topic | Deviation |
| ----- | --------- |
| A dish written by a model (2026-11-18) | When a swap of the schedule exhausted the curated library and the stored dishes of a slot, a model writes one dish with its nutrition. Same guards as the estimate below: a plausibility check, one shared row in `nutrition_ai_meal`, shown as an estimate. See `schedule-implementation.md` §8.1b. |
| A number written by a model (2026-11-18) | `AGENTS.md` says a model never produces a number. The product owner decided that a dish the curated library does not know gets an AI estimate instead of zero calories. The estimate is the only number a model writes in AIVO; it is guarded by the plausibility check, stored once for every user, and always marked as an estimate the user confirms. A reviewed food belongs in the curated library. |

## "Fits the remaining calories" (2026-11 review fix)

`FITS_REMAINING_CALORIES` was given to every dish below the calories left
for the day, so a 693 kcal dish was said to use up 2,265 kcal. The reason now
requires the dish to be within ±15 % of the remaining calories
(`coversRemainingCalories`, `REMAINING_CALORIES_FIT_TOLERANCE` in
`packages/analytics/src/meal-suggestion.ts`). A dish outside the band gets no
calorie reason. The curated orange juice (`meal-tra-chan`) is a `SNACK` only.
