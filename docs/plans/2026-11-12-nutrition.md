# Nutrition Feature Implementation Plan

**Goal:** Implement the Nutrition feature specified in `docs/features/nutrion.md`: photo recognition → portion estimation → user confirmation → meal logging → daily nutrition target comparison → recommendation of the next meal by budget/time/goal → daily and weekly meal plans.

**Architecture:** `apps/api` is the only authority (route → auth middleware → validation → service → repository). Shared contracts live in `packages/types` (enums and DTOs) and `packages/validation` (zod schemas), and a new `packages/nutrition-content` holds the Vietnamese local food library + recipes + pure nutrition calculation functions, so Web/Mobile/API all share the same data and arithmetic. AI recognition is abstracted behind a `NutritionVisionProvider` interface; the Cloudflare Workers AI adapter only calls the model and returns a structured result, and the model ID comes from Worker vars instead of being hardcoded in the domain code. Recommendations and plans are **deterministic**: candidate retrieval → hard constraint filtering → nutrition calculation → deterministic sorting/optimization. The AI is only responsible for photo recognition and (optionally) explanation copy.

**Tech Stack:** Hono 4 + Cloudflare Workers + D1 + Workers AI + R2 (optional, not enabled) + Zod 4 + Vitest + Next.js (vinext) + Expo Router + Playwright

**Spec:** `docs/features/nutrion.md`

---

## Global Constraints

- The server is the only authority for meal logging, scanning, recommendations and meal plans; clients must not compute nutrition targets themselves and must not decide recommendation results themselves.
- Nutrition targets come from Plan Generation (`initial_plan.nutrition`); the Nutrition UI must not compute or override targets independently.
- Nutrition data is sensitive health information: it must not be written to logs, must not enter analytics events, and raw images must not be written to general logs.
- AI output must pass schema validation; free-form text returned by a model must never become an application contract.
- Nutrition values and prices must not be invented: nutrition values must come from the structured food data in `packages/nutrition-content`, prices must carry a `source` and `observedAt`, and the UI must label them as estimates.
- Hard constraints (allergies, dietary restrictions, budget ceiling, time ceiling) must not be violated "in order to have a result".
- AI configuration such as model IDs and confidence thresholds comes from Worker vars, not hardcoded in routes or services.
- No new dependencies besides the official Expo camera/image/compression modules; nutrition calculation introduces no new dependencies.
- No new R2/D1/KV bindings unless object storage is genuinely required (the MVP does not need it).
- TypeScript strict; Web uses the existing Tailwind tokens and Plus Jakarta Sans; Mobile uses the existing theme and touch target conventions.
- Error responses always use `{ "error": { "code": "...", "message": "..." } }` and never leak internal errors.

## Verified External Facts (2026-11-12)

Vision-capable models and prices in the current Cloudflare Workers AI catalog (pulled through the Cloudflare API from `/ai/models/search`):

| Model                                        | Task                     | Input $/M token | Output $/M token |
| -------------------------------------------- | ------------------------ | -------------- | --------------- |
| `@cf/meta/llama-3.2-11b-vision-instruct`      | Text Generation (vision) | 0.0485         | 0.676           |
| `@cf/zai-org/glm-5.3-flash`                   | Text Generation (vision) | 0.15           | 0.5             |
| `@cf/meta/llama-4-scout-17b-16e-instruct`     | Text Generation (vision) | 0.27           | 0.85            |
| `@cf/moondream/moondream3.1-9B-A2B`           | Image-to-Text            | 0.3            | 1.0             |

- Workers AI supports JSON Mode (`response_format` + `json_schema`) for structured output.
- The image input format is a base64 data URI (`image` field + `messages`), as shown in the official Llama Vision tutorial.
- Selection: `FAST = @cf/meta/llama-3.2-11b-vision-instruct` (cheapest vision input), `STANDARD = @cf/zai-org/glm-5.3-flash` (natively multimodal, good value), `FALLBACK = @cf/meta/llama-4-scout-17b-16e-instruct`. All are configured through vars and can be swapped without redeploying.

---

## Review Focus

1. Any unauthenticated call to a nutrition endpoint → must return 401 and must not leak another user's meal records.
2. User A's `scanId` / `mealId` / `mealPlanId` passed by user B → must return 404/403 and return no content.
3. The client forges `calories` / `protein` targets in a recommendation request → the server must ignore them; the real target only comes from the server-side plan.
4. A candidate food hits an allergen/dietary restriction → that candidate must be filtered out and must never appear even with a high ranking score; when there is no candidate, return an explainable failure instead of relaxing the constraint.
5. A low-confidence scan → must return `UNABLE_TO_ESTIMATE` / `NEEDS_REVIEW` and allow the user to add the food manually, and must not output low-confidence nutrition values "in order to have a result".
6. The same image submitted repeatedly → must reuse the existing scan result and must not trigger inference again (deduplication keyed by image content hash).
7. After editing or deleting a meal, the daily total must change accordingly, and deleted meals must not be counted again.
8. A plan budget that cannot cover all meals → must return the infeasibility reason (which constraint conflicts) and must not generate a plan that exceeds the budget.

---

## Task 1: Shared Contracts (types / validation)

**Files:**

- Create: `packages/types/src/nutrition.ts`
- Modify: `packages/types/src/index.ts`
- Create: `packages/validation/src/nutrition.ts`
- Modify: `packages/validation/src/index.ts`
- Create: `packages/validation/src/nutrition.test.ts`

**Interfaces:**

- Produces (`@aivo/types`): `MealType`, `MealSource`, `NutritionSource`, `FoodCategory`, `DietTag`, `PortionUnit`, `ConfidenceLevel`, `ScanStatus`, `PriceSource`, `NutritionTarget`, `NutritionSummary`, `PortionAmount`, `MealFood`, `Meal`, `DailyNutrition`, `FoodScanCandidate`, `FoodScan`, `FoodOption`, `MoneyAmount`, `RecommendationReason`, `MealRecommendation`, `RecommendationRequest`, `RecommendationResponse`, `MealPlanRequest`, `MealPlanMeal`, `MealPlanDay`, `MealPlan`, `NutritionErrorCode`.
- Produces (`@aivo/validation`): `nutritionScanRequestSchema`, `mealFoodInputSchema`, `createMealRequestSchema`, `updateMealRequestSchema`, `recommendationRequestSchema`, `mealPlanRequestSchema`, `mealPlanReplaceRequestSchema`, `portionAmountSchema`, `nutritionSummarySchema`.

**Steps:**

- [x] Define all enums and DTOs in `packages/types/src/nutrition.ts`; the `NutritionSummary` fields are fixed to `calories` / `protein` / `carbohydrates` / `fat` / `fiber` (`fiber` may be 0 when no source is available).
- [x] Merge `NutritionErrorCode` into `ApiErrorCode` in `packages/types/src/index.ts` and add `export * from "./nutrition"`.
- [x] Write `packages/validation/src/nutrition.test.ts`: a valid scan request passes; a negative portion is rejected; a zero portion is rejected; an unknown `mealType` is rejected; an unknown `NutritionSource` is rejected; a negative recommendation budget is rejected; `maxTimeMinutes` above 240 is rejected; an empty meal food list is rejected; an empty plan `meals` list is rejected.
- [x] Implement the matching zod schemas in `packages/validation/src/nutrition.ts` and export them.
- [x] Run `pnpm --filter @aivo/types check-types`, `pnpm --filter @aivo/validation test` and `pnpm --filter @aivo/validation check-types`.

---

## Task 2: Vietnamese Local Food Library And Nutrition Calculation (packages/nutrition-content)

**Files:**

- Create: `packages/nutrition-content/{package.json,tsconfig.json,eslint.config.mjs,vitest.config.ts}`
- Create: `packages/nutrition-content/src/{foods.ts,meals.ts,calculate.ts,copy.ts,index.ts}`
- Create: `packages/nutrition-content/src/calculate.test.ts`

**Interfaces:**

- Produces: `CuratedFood` (id, name, nameEn, category, per100g: NutritionSummary, typicalServingGrams, pieceGrams?, tags, allergens, diet, priceVnd?, prepMinutes?, observedAt), `CuratedMeal` (id, name, nameEn, mealTypes, ingredients: {foodId, grams}[], prepMinutes, priceVnd, priceSource, observedAt, tags, allergens, diet, steps[]).
- Produces: `FOODS`, `MEALS`, `FOOD_BY_ID`, `MEAL_BY_ID`.
- Produces: `scaleToGrams(per100g, grams): NutritionSummary`, `sumNutrition(items): NutritionSummary`, `portionToGrams(food, portion): number`, `gramsToPortion(food, grams): PortionAmount`, `mealNutrition(meal): NutritionSummary`, `mealCost(meal): number`, `mealPrepMinutes(meal): number`, `foodsMatching(text): CuratedFood[]`.

**Steps:**

- [x] Write `calculate.test.ts`: `scaleToGrams` scales proportionally and rounds to whole numbers (kcal) and 1 decimal place (grams); `sumNutrition` sums correctly; `portionToGrams` returns directly for `GRAM` and uses `pieceGrams` for `PIECE`; a `PIECE` food without `pieceGrams` throws; `mealNutrition` equals the sum of its ingredients; `foodsMatching` matches both Vietnamese and English names and ignores case and diacritics.
- [x] Implement `calculate.ts` (pure functions, no business decisions).
- [x] Populate `foods.ts`: at least 45 common Vietnamese ingredients/dishes (rice, noodles, pho, soups, meat, seafood, eggs, soy products, vegetables, fruit, drinks, snacks), each with real per100g values and an `observedAt`.
- [x] Populate `meals.ts`: at least 24 complete recipes (breakfast/lunch/dinner/snack), with ingredients pointing at the ids in `foods.ts`, prices and times as estimates carrying `priceSource: "CURATED_ESTIMATE"`.
- [x] Run `pnpm --filter @aivo/nutrition-content test` and `check-types`.

---

## Task 3: API Data Layer (Migrations + Repositories)

**Files:**

- Create: `apps/api/migrations/0003_aivo_nutrition.sql`
- Modify: `apps/api/src/db/types.ts`
- Create: `apps/api/src/db/repositories/nutrition.repository.ts`
- Modify: `apps/api/test/fakes/memory.ts`

**Interfaces:**

- Produces: the `NutritionRepository` interface (`createScan`, `findScanById`, `findScanByImageHash`, `saveMeal`, `findMealById`, `listMealsByDate`, `listMealsByUser`, `deleteMeal`, `createMealPlan`, `findMealPlanById`, `listRecentFoods`, `savePreference`, `listPreferences`).
- Produces: row types `FoodScanRow`, `MealRow`, `MealFoodRow`, `MealPlanRow`, `MealPlanMealRow`, `FoodPreferenceRow`.
- Produces: `createD1NutritionRepository(db)`.

**Steps:**

- [x] Write the migrations: `nutrition_scan` (id, user_id, image_hash, status, meal_type, model, confidence, estimated_nutrition JSON, created_at, with a unique index on `(user_id, image_hash)` guaranteeing deduplication), `nutrition_scan_candidate`, `nutrition_meal` (id, user_id, type, consumed_at, source, scan_id, nutrition JSON, created_at), `nutrition_meal_food`, `nutrition_meal_plan`, `nutrition_meal_plan_meal`, `nutrition_food_preference`.
- [x] Implement the D1 repository, using bound parameters for every statement; JSON columns fall back to an empty structure on parse failure instead of throwing.
- [x] Add the in-memory implementation to `apps/api/test/fakes/memory.ts`, where `createScan` reproduces the `(user_id, image_hash)` uniqueness.
- [x] Run `pnpm --filter api test` and keep it green.

---

## Task 4: API Domain Layer (Nutrition Calculation + Targets + Resolution + Scan Service)

**Files:**

- Create: `apps/api/src/features/nutrition/nutrition.errors.ts`
- Create: `apps/api/src/features/nutrition/nutrition.config.ts`
- Create: `apps/api/src/features/nutrition/target.service.ts`
- Create: `apps/api/src/features/nutrition/food.service.ts`
- Create: `apps/api/src/features/nutrition/scan/food-vision.provider.ts`
- Create: `apps/api/src/features/nutrition/scan/cloudflare-vision.provider.ts`
- Create: `apps/api/src/features/nutrition/scan/food-scan.service.ts`
- Create: `apps/api/src/features/nutrition/scan/{food-scan.service,cloudflare-vision.provider}.test.ts`

**Interfaces:**

- Produces: `resolveNutritionConfig(env)` → `{ visionFastModel, visionStandardModel, visionFallbackModel, visionConfidenceThreshold, maxImageBytes }`.
- Produces: the `NutritionVisionProvider` interface: `analyzeFoodImage(input: { imageBase64: string; mediaType: string }): Promise<FoodVisionResult>`; `FoodVisionResult = { foods: { name: string; localName: string | null; estimatedAmount: { value: number; unit: PortionUnit }; confidence: number }[]; mealConfidence: number }`.
- Produces: `NutritionTargetService.getTarget(userId, date): Promise<NutritionTarget | null>` (from `initial_plan.nutrition`).
- Produces: `FoodService.resolveCandidate(candidate): ResolvedFood | null` (matches `packages/nutrition-content` by name/local name and returns the matched food plus the computed nutrition and `NutritionSource`).
- Produces: `FoodScanService.analyze({ userId, imageBase64, mediaType, mealType })`, `FoodScanService.getScan(userId, scanId)`, `FoodScanService.confirm(userId, scanId, foods)`.
- Produces: `NutritionError` (`code` ∈ `NutritionErrorCode`, `status`).

**Steps:**

- [x] Write `food-scan.service.test.ts`: a valid AI output → the candidates are resolved into structured foods; AI output not matching the schema → returns `SCAN_FAILED` and writes nothing to the database; model timeout/error → falls back to the fallback model; confidence below the threshold → marks `NEEDS_REVIEW`; a repeated request with the same image hash → reuses the existing scan and does not call the provider again; the provider throwing raw image content → it does not appear in the error message.
- [x] Write `cloudflare-vision.provider.test.ts` (with a fake AI binding): calls `env.AI.run(model, { messages, image, response_format })` correctly; prefers the fast model; when the fast output has insufficient confidence it switches to the standard model; when both fail it uses the fallback model; the returned JSON is validated against the zod schema and an invalid payload throws.
- [x] Implement `nutrition.config.ts` and `nutrition.errors.ts`.
- [x] Implement the `food-vision.provider.ts` interface and the `cloudflare-vision.provider.ts` adapter (JSON Mode + `json_schema`; the prompt explicitly requires a Vietnamese `localName`, grams and confidence, and requires the model not to output nutrition values).
- [x] Implement the name resolution in `food.service.ts` (case-insensitive, diacritic-insensitive, Vietnamese name first).
- [x] Implement `food-scan.service.ts`: image hash deduplication → provider call → schema validation → name resolution → estimated nutrition calculation → persistence.
- [x] Implement `target.service.ts`: reads `initial_plan.nutrition` and converts it into a `NutritionTarget`, returning `null` when there is no plan.
- [x] Run `pnpm --filter api test`.

---

## Task 5: API Domain Layer (Meal Logging + Daily Summary + Recommendations + Meal Plans)

**Files:**

- Create: `apps/api/src/features/nutrition/diary/meal.service.ts`
- Create: `apps/api/src/features/nutrition/recommendation/recommendation.service.ts`
- Create: `apps/api/src/features/nutrition/planning/meal-plan.service.ts`
- Create: `apps/api/src/features/nutrition/planning/meal-plan.optimizer.ts`
- Create: `apps/api/src/features/nutrition/{diary/meal.service,recommendation/recommendation.service,planning/meal-plan.service}.test.ts`

**Interfaces:**

- Produces: `MealService.confirmScan(userId, scanId, foods)`, `MealService.createManual(userId, input)`, `MealService.update(userId, mealId, foods)`, `MealService.delete(userId, mealId)`, `MealService.getToday(userId, date): Promise<DailyNutrition>`, `MealService.listHistory(userId, from, to)`.
- Produces: `RecommendationService.recommend(userId, request): Promise<RecommendationResponse>`.
- Produces: `MealPlanService.create(userId, request)`, `MealPlanService.get(userId, planId)`, `MealPlanService.replace(userId, planId, mealId, reason)`, `MealPlanService.complete(userId, planId, mealId, actualMealId | null)`, `MealPlanService.listPlans(userId)`.
- Produces: `MealPlanOptimizer.buildPlan(request, context): MealPlanDay[]` (a pure function, unit testable).

**Steps:**

- [x] Write `meal.service.test.ts`: confirming a scan creates one meal whose nutrition equals the sum of its foods; editing the foods changes the meal nutrition; deleting a meal lowers the daily total; the daily total aggregates by the user's local date; with no meals today it returns zeroes without inventing values beyond the target; a cross-user read returns 404.
- [x] Implement `meal.service.ts`.
- [x] Write `recommendation.service.test.ts`: budget filtering (candidates over budget are excluded); time filtering; hard allergen filtering; the recommendation never exceeds the remaining calories; the ordering is stable and repeatable; with no candidates it returns an empty array without violating hard constraints; each recommendation carries at least one reason; prices are labelled as estimates.
- [x] Implement `recommendation.service.ts` (candidate retrieval → hard constraint filtering → nutrition calculation → deterministic sorting → reason generation).
- [x] Write `meal-plan.service.test.ts`: generates a 7 day plan; the number of meals per day is correct; the weekly budget is not exceeded (an explainable error is thrown when infeasible); replacing a meal still satisfies the hard constraints; completing a planned meal records the actual meal; when the actual meal differs from the plan the daily total uses the actual values; repeated create requests are idempotent.
- [x] Implement `meal-plan.optimizer.ts` (greedy + minimal macro deviation + repetition penalty + budget constraint) and `meal-plan.service.ts`.
- [x] Run `pnpm --filter api test`.

---

## Task 6: API Route Layer

**Files:**

- Create: `apps/api/src/features/nutrition/nutrition.routes.ts`
- Create: `apps/api/src/features/nutrition/nutrition.routes.test.ts`
- Modify: `apps/api/src/index.ts`
- Modify: `apps/api/src/middleware/error.middleware.ts`
- Modify: `apps/api/wrangler.jsonc`
- Modify: `apps/api/.dev.vars.example`

**Interfaces:**

- Produces (all require authentication):
  - `POST /nutrition/scans` (multipart, fields `image` + `mealType`)
  - `GET /nutrition/scans/:id`
  - `POST /nutrition/meals` (body: `scanId` + `foods[]`, or a manual `type`/`consumedAt`/`foods[]`)
  - `PUT /nutrition/meals/:id`
  - `DELETE /nutrition/meals/:id`
  - `GET /nutrition/today`
  - `GET /nutrition/history`
  - `GET /nutrition/foods?query=`
  - `POST /nutrition/recommendations`
  - `POST /nutrition/meal-plans`
  - `GET /nutrition/meal-plans`
  - `GET /nutrition/meal-plans/:id`
  - `POST /nutrition/meal-plans/:id/meals/:mealId/replace`
  - `POST /nutrition/meal-plans/:id/meals/:mealId/complete`
- Consumes: `requireAuth`, `getAuthContext` and the services.

**Steps:**

- [x] Write the route tests: unauthenticated returns 401; a scan without an image returns 400; a successful scan returns `NEEDS_CONFIRMATION` with estimated nutrition; no meal is written before confirmation; the meal is written after confirmation; an invalid portion returns 400; a recommendation request ignores client-forged target fields; a cross-user `mealId` returns 404; an upload over the size limit returns 400.
- [x] Implement thin routes (param extraction → validation → service call → response mapping).
- [x] Mount `/nutrition/*` in `index.ts`, reusing the auth CORS rules.
- [x] Map `NutritionError` in `error.middleware.ts`.
- [x] Add `"ai": { "binding": "AI" }` and the nutrition related vars (model IDs, confidence threshold, max image bytes) to `wrangler.jsonc`.
- [x] Run `pnpm --filter api test`, `check-types` and `lint`.

---

## Task 7: Web Client

**Files:**

- Create: `apps/web/src/features/nutrition/api.ts`
- Create: `apps/web/src/features/nutrition/components/{nutrition-home,scan-result,food-editor,macro-bars,recommendation-card,meal-plan-view}.tsx`
- Create: `apps/web/src/features/nutrition/nutrition-page.tsx`
- Create: `apps/web/app/nutrition/page.tsx`
- Modify: `apps/web/app/app/page.tsx` (add the Nutrition entry point)
- Create: `apps/web/e2e/nutrition.spec.ts`

**Steps:**

- [x] Write the Playwright cases (intercepting the API): the today page shows consumed versus target; upload an image → analyze → edit the portion → confirm → the meal appears in today; set a budget and time for recommendations → the results are filtered by budget; generate a meal plan → replace one meal → save.
- [x] Implement the API client (cookie credentials + `toApiError`).
- [x] Implement the components and page: the target progress bar (never conveying values through colour alone), the scan upload and result confirmation, recommendation cards and filters, and the meal plan view.
- [x] Run `pnpm --filter web test`, `check-types`, `lint` and `test:e2e`.

---

## Task 8: Mobile Client

**Files:**

- Modify: `apps/mobile/package.json` (add `expo-camera`, `expo-image-picker`, `expo-image-manipulator`)
- Modify: `apps/mobile/app.json` (camera and photo library permission descriptions)
- Create: `apps/mobile/src/features/nutrition/api.ts`
- Create: `apps/mobile/src/features/nutrition/theme.ts`
- Create: `apps/mobile/src/features/nutrition/hooks/use-nutrition.tsx`
- Create: `apps/mobile/src/features/nutrition/camera/food-capture.tsx`
- Create: `apps/mobile/src/features/nutrition/components/{macro-progress,food-editor,recommendation-card,meal-plan-view}.tsx`
- Create: `apps/mobile/src/features/nutrition/screens/{nutrition-home,scan-result,recommendation,meal-plan}-screen.tsx`
- Create: `apps/mobile/src/app/(tabs)/nutrition.tsx`
- Create: `apps/mobile/src/features/nutrition/api.test.ts`

**Steps:**

- [x] Add the camera/image/compression modules with `npx expo install`.
- [x] Write the API client tests (bearer credentials, error code parsing).
- [x] Implement the API client and the hook.
- [x] Implement photo capture/photo library selection + compression (stripping EXIF and not keeping location data) + upload.
- [x] Implement the four screens for today, scan results, recommendations and meal plans (safe area, touch targets, loading/empty/error states).
- [x] Run `pnpm --filter mobile test`, `check-types` and `lint`.

---

## Task 9: End To End Verification And Documentation

**Files:**

- Modify: `docs/features/nutrion.md` (add implementation notes)
- Modify: `docs/plans/2026-11-12-nutrition.md` (this file)

**Steps:**

- [x] Run `pnpm lint`, `pnpm check-types`, `pnpm test` and `pnpm build`.
- [x] Run the Web Nutrition flow end to end with Playwright (scan → confirm → today → recommend → plan).
- [x] Review the complete diff and remove temporary code and unused exports.
- [x] Record the deviations between the implementation and the spec, and their reasons, at the end of `docs/features/nutrion.md`.

---

## Implementation Result And Deviations From The Spec (completed 2026-11-12)

1. **The food library and recipes live in `packages/nutrition-content` instead of the database.** Section §56 of the spec lists entities such as Food/FoodNutrition/Recipe. Vietnamese local foods and recipes are **versioned static data**; putting them in the database would require a large seed migration and would let the client and server drift apart. The database only stores **user-generated** data (scans, meals, plans, preferences). Nutrition calculation results are still persisted per meal, so the "deterministic and auditable" goal is unchanged.
2. **The MVP does not introduce R2.** Sections §9/§10 of the spec recommend uploading to R2 and then deleting. The MVP instead submits the image directly to the API as multipart, keeping only the content hash and the analysis result after inference and never the image bytes; this also satisfies the privacy requirements of "not public, no predictable URL exposed, metadata removed", and avoids adding an object storage binding for the MVP.
3. **Recommendation explanation copy is deterministic and does not call an LLM.** The pipeline in §29 of the spec allows an "AI Explanation" as a final step. The MVP generates the reasons from the constraints that were hit using deterministic rules (high protein / fits the remaining calories / within budget / about N minutes), which avoids paying for a model call for a single sentence and avoids black-box copy such as "AI recommends this". The interface layer still reserves a place for an explanation provider.
4. **The three vision model tiers are configured through vars.** §14 of the spec requires that model IDs are not hardcoded in the code, and §60 requires centralized configuration. The implementation puts the three model IDs and the confidence threshold into the `vars` of `wrangler.jsonc`, read through `resolveNutritionConfig`.
5. **All price data is `CURATED_ESTIMATE`.** §33 of the spec requires distinguishing price sources. The MVP has no live merchant prices, so all prices come from recipe estimates, the UI always labels them as an estimate, and they carry an `observedAt`.
6. **An infeasible weekly budget returns an explainable error.** §71 of the spec requires pointing out the conflicting constraint. The MVP returns `NUTRITION_PLAN_INFEASIBLE` when the budget cannot cover the required meals, explaining that the budget constraint conflicts, instead of silently relaxing it.
7. **The scan route is `POST /nutrition/scans` (plural).** §51 of the spec suggests `POST /nutrition/scan`. The plural form is symmetric with `GET /nutrition/scans/:id` and is consistent with the repository's existing resource-style naming such as `GET /nutrition/history` and `POST /nutrition/meal-plans`.
8. **Nutrition is a standalone route group on Mobile and does not occupy a bottom tab.** §4 of the spec suggests `Nutrition → Today / Scan / Recommendations / Meal Plan / History` and notes that "the mobile bottom navigation placement must follow the overall AIVO navigation architecture". The implementation puts Nutrition in the `src/app/nutrition/*` route group, reachable from the home screen, and keeps the bottom tabs as Home / Explore so that no bottom navigation slot is taken without an overall navigation decision.
9. **Clients do not compute nutrition values.** §21 of the spec requires nutrition values to come from a trusted source. The implementation has the server return the final grams and nutrition for each candidate, while the client only displays them and passes a "grams changed → resubmit" payload through, so neither Web nor Mobile converts locally.
10. **Not implemented: Saved Meals (§48), Recent Foods (§49), preference learning (§50), adaptive plans (§46), AI caching (§57), model evaluation (§59).** These belong to the later stages of the spec; the MVP first delivers the main flow of scan → confirm → record → compare → recommend → plan.
11. **New dependencies `expo-image-picker` and `expo-image-manipulator`.** Mobile photo capture and photo library selection had no reusable implementation in the repository, and `expo-image-manipulator` handles stripping EXIF data, resizing and compression, which satisfies the privacy requirements of §9/§10.
12. **Scan candidates carry a `foodId` back to the confirmation step.** §21/§52 of the spec require nutrition values to come from a trusted source, but the scan response candidates originally only had names and grams; the client sent `{ name, amount, grams }` back on confirmation, so the server could not rematch against the food library and the confirmed meal nutrition was always 0. The implementation adds `foodId` to `FoodScanCandidate` (resolved against the food library by the server during AI recognition), the client sends it back unchanged, and the server uses it to look the value up in `@aivo/nutrition-content`, while the client still does not participate in nutrition computation. The database adds a matching `food_id` column to `nutrition_scan_candidate`.

---

## Verification Results (2026-11-12)

```text
pnpm lint          ✅ all 9 workspaces passed
pnpm check-types   ✅ all 9 workspaces passed
pnpm test          ✅ 7 workspaces, all 438 tests passed
pnpm build         ✅ Web build passed, 4 nutrition routes registered
wrangler --dry-run ✅ Worker bundle passed, the AI binding and 5 NUTRITION_* variables are in effect
pnpm test:e2e      ✅ 34 Playwright cases passed (6 of them for the nutrition flow)
```
