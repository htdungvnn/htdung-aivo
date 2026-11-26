# Rebuild the nutrition of the Web app on the Stitch design

**Date:** 2026-11-24
**Branch:** `feature/web-nutrition-stitch`
**Stitch project:** `15267765262943648802` (htdung-aivo)

## 1. The goal

The Stitch project of AIVO carries two desktop screens of the nutrition
destination:

| Screen | Stitch id | Title |
| --- | --- | --- |
| 4 | `faf16169dd2341ebbc7c450222bfcb98` | Kế hoạch thực đơn & Bữa ăn theo tuần |
| 5 | `0d579a2776c342f7bbb28a5486c92c30` | Gợi ý bữa ăn AI & Ước tính dinh dưỡng |

The Web app now follows them. The screens keep the behaviour of the product:
every number comes from the server, the client never computes a metric and
never decides which dish fits.

## 2. What the design gives and what it does not

The design is a mockup, so some of it cannot be built as it is drawn. The
rules of the product win over the mockup:

| The design shows | What the Web app shows | Why |
| --- | --- | --- |
| A sidebar with six destinations | The shell of the app (`AppShell`) | The navigation is already shared by the two clients and lives in `packages/navigation`. A second sidebar would duplicate it. |
| A top bar with a bell and an avatar | The shell of the app | Same reason. |
| `AI Meal Engine v2.4 • Active` | The name of the feature only | AIVO has no version of the engine to show. |
| A heart rate, a sleep and a wearable | Nothing | AIVO has no source for them. A metric that could not be measured is shown as missing, never invented. |
| The pictures of the dishes | The pictures of the catalog of the dishes | The bytes live in R2 and D1 keeps the address. A dish without a picture shows a placeholder. |
| "Đã kiểm định định lượng calo Việt Nam" | Nothing | AIVO has not been certified. |
| A grocery list of 14 ingredients | A button that opens the food library | There is no grocery list in the product. |
| A `Mục tiêu: Duy trì cân nặng + Tăng cơ nhẹ` badge | The goal of the user, when the server knows it | The goal lives in the onboarding profile of the user. |

## 3. The three views of the nutrition

The design splits the nutrition destination into three views. They get three
addresses, the way the Coach workspace does, so a link, a reload and the back
button land on the same view.

| View | Address | Screen |
| --- | --- | --- |
| 1. Gợi ý món ăn AI | `/plan/nutrition/recommendations` | `RecommendationsScreen` |
| 2. Kế hoạch thực đơn tuần | `/plan/nutrition/meal-plan` | `MealPlanScreen` |
| 3. Nhật ký & Quét ảnh | `/plan/nutrition` | `NutritionHome` |

The bar of tabs is shared by the three views (`NutritionTabs`), the way
`CoachTabs` is shared by the three views of the coach.

## 4. The pieces

### 4.1 The shared shell of the nutrition

`apps/web/src/features/nutrition/nutrition-workspace.tsx` holds the header of
the destination and the bar of the tabs. It reads the address, so the tabs and
the screen always agree.

### 4.2 The week plan

`apps/web/src/features/nutrition/components/meal-plan-view.tsx` is rewritten
on the design:

- the three summary cards of the design (the energy, the protein and the cost)
  are computed by `packages/analytics`, never in the component;
- the week is a row of seven days, each one showing its calories and its cost;
- every planned meal is a row with the picture of the dish, the slot, the
  calories, the protein, the preparation time and the price;
- the meal the user already ate is marked as such;
- a dish of the plan is swapped with the reason the user gives.

The plan has to carry the picture of the dish, so the API has to answer it.

### 4.3 The AI menu

`apps/web/src/features/nutrition/components/recommendation-panel.tsx` is
rewritten on the design:

- the meal slot, the budget, the preparation time and the preferences of the
  dish;
- the card of the target of the day, with the calories and the three macros
  that are left;
- the dishes as a grid of cards with the picture, the price, the calories and
  the protein.

### 4.4 The pictures of the dishes of a plan

`MealPlanMeal` carries an `image` today only on a recommendation. The plan
needs the same, so:

- `packages/types` adds the `image` to `MealPlanMeal`;
- `packages/validation` adds it to the response schema;
- `apps/api` reads the pictures of the catalog for the dishes of a plan and
  attaches them;
- the table `catalog_meal_image` is seeded with the pictures of the library.

### 4.5 The engine of the summary

`packages/analytics` gains `meal-plan-summary.ts`, which turns a plan and a
target into the three cards of the design. The engine is pure: it reads no
clock and no database, so the two clients show the same numbers.

## 5. The files

| File | What |
| --- | --- |
| `packages/analytics/src/meal-plan-summary.ts` | The engine of the three cards of the week |
| `packages/analytics/src/meal-plan-summary.test.ts` | Its tests |
| `packages/analytics/src/index.ts` | The exports of the engine |
| `packages/types/src/nutrition.ts` | The `image` of a planned meal |
| `packages/validation/src/responses.ts` | The schema of the new field |
| `apps/api/src/features/nutrition/planning/meal-plan.service.ts` | The pictures of the dishes of a plan |
| `apps/api/src/features/nutrition/planning/meal-plan.service.test.ts` | Its tests |
| `apps/api/migrations/0025_aivo_meal_image_seed.sql` | The pictures of the library |
| `apps/web/src/features/nutrition/nutrition-tabs.tsx` | The bar of the three views |
| `apps/web/src/features/nutrition/nutrition-workspace.tsx` | The shell of the destination |
| `apps/web/src/features/nutrition/meal-plan-screen.tsx` | The screen of the week |
| `apps/web/src/features/nutrition/components/meal-plan-view.tsx` | The view of the week |
| `apps/web/src/features/nutrition/recommendations-screen.tsx` | The screen of the AI menu |
| `apps/web/src/features/nutrition/components/recommendation-panel.tsx` | The panel of the AI menu |
| `apps/web/src/features/nutrition/components/recommendation-card.tsx` | The card of a dish |
| `apps/web/src/features/nutrition/nutrition-home.tsx` | The diary, now on the field of the brand |
| `packages/i18n/src/dictionaries/web-nutrition.ts` | The copy of the three views |
| `packages/i18n/src/dictionaries/index.ts` | The registration of the dictionary |
| `packages/navigation/src/routes.ts` | The routes of the three views |

## 6. Validation

- `pnpm --filter @aivo/analytics test`
- `pnpm --filter @aivo/api test`
- `pnpm --filter @aivo/web test`
- `pnpm --filter @aivo/web check-types`
- `pnpm --filter @aivo/web lint`
- `pnpm --filter @aivo/i18n check-types`
- `pnpm --filter @aivo/types check-types`
- `pnpm --filter @aivo/validation check-types`

## 7. The risks

| Risk | How it is covered |
| --- | --- |
| The plan of the user has no picture, because the table was never seeded | The client draws a placeholder, the same way it does for a recommendation without a picture. |
| A metric of the design needs a source AIVO does not have | It is not shown at all. Nothing is invented. |
| The cost of the plan of a day is the sum of the prices of its dishes | The API already computes it (`estimatedCost`). The client only renders it. |
| The swap is metered | The refusal of the server is a paywall, not an error. The screen shows `FeaturePaywall`. |
