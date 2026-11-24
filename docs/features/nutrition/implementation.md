# Nutrition — Implementation Notes

> Specification: [`nutrition.md`](README.md). This note was created on
> 2026-11-18 with the rework of the food scan; it documents the scan. The
> diary, the recommendations and the meal plans are not described here yet.

## The daily loop of the nutrition (2026-11-24)

The nutrition home is the screen a user opens every day. It used to be a
screen of numbers and of seven links, and the user had to read it to work
out what the app expected of them. The rework answers three questions in one
read: how much of the day is done, what to do next, and what the plan of the
day says.

### The one read

`GET /nutrition/diary` (`apps/api/src/features/nutrition/diary/nutrition-diary.service.ts`)
answers with everything the home needs:

| Part of the answer | Where it is computed |
| ------------------ | -------------------- |
| `consumed`, `target`, `remaining` | `MealService.getToday` |
| `meals` | `MealService.listMealsOfDay` |
| `expectedSlot`, `remainingSlots` | `packages/analytics/src/meal-slot.ts` |
| `plan` | `packages/analytics/src/meal-plan-state.ts` |
| `recentFoods` | `packages/analytics/src/recent-foods.ts` |

The clients read one endpoint instead of two, and they never decide the slot
of the day themselves. The slot is the hour of the **user**, not the hour of
the server: the endpoint takes the timezone of the client (`tz`) and falls
back to the timezone of the product.

The timezone of the request is applied to every part of the answer, not only
to the slot: the meals of the day and the consumed amount are grouped in the
calendar of the user too. A meal eaten at 23:30 belongs to that day for the
user, and the `consumed` amount and the `meals` list never disagree.

### The rules of the slot of the day

The engine is pure: the caller passes the hour, so the same moment always
produces the same slot.

| Slot | Opens | Closes |
| ---- | ----- | ------ |
| Breakfast | 05:00 | 10:00 |
| Lunch | 10:00 | 16:00 |
| Dinner | 16:00 | 23:00 |

- The slot of the hour is proposed when the user did not log it yet.
- When the user already logged the slot of the hour, the engine proposes the
  next slot that is still to come.
- The snack is never a slot of the day: it is an addition, so it never
  replaces a main meal.
- At 03:00 no slot is open. The screen then offers the generic "log a meal".

### The day with no meal is not a day of zero calories

The consumed amount of a day the user never logged is `0`, because the sum of
no meal is zero. Showing "0 / 1.840 kcal" tells the user they failed a day
they never started, so both clients show a dash (`nutrition.unknownValue`)
when the diary of the day holds no meal at all.

### The state of the plan of the day

The plan of the day is a line on the home: "Plan of today: 1/3 dishes eaten".
A planned dish counts as eaten when the user marked it as eaten, or when the
diary of the day holds a meal of the same slot.

The days of a plan of a week carry their date, filled from the day the plan
was built for. `dayOfPlan` finds the day of today by its date, and falls back
to the index of the day when the dates were never filled.

### The slot is chosen at the confirmation, not before the photo

The user photographs the dish before he knows when he will eat it. The slot
picker therefore moved from the capture step to the confirmation step, in
both clients.

- `POST /nutrition/scans` takes an optional `mealType` and an optional `tz`.
  Without a slot, the server uses the slot the day expects right now.
- `POST /nutrition/meals` takes the slot of the meal. The `type` of the
  request overrides the slot of the scan, so the confirmation can move the
  meal.

### The foods the user ate recently

The manual entry opens on an empty search field. The dish the user ate
yesterday is the dish they will type today, so the library offers the recent
foods in one tap.

`recentFoods` reads the meals of the last 14 days and returns the foods
without a duplicate, the most recent first. The curated id travels with the
food, so the diary takes the nutrition from the library of the server and
never from the client.

## The Meals destination of the Mobile app

The Meals destination was rebuilt on the forest field of the brand
(2026-11-23). It shares the palette of the Home page, the Plan page and the
Coach assistant, so the four destinations read as one product.

| Part | Where |
| ---- | ----- |
| The palette of the destination | `apps/mobile/src/features/nutrition/meals/theme.ts` |
| The scale of the destination | `apps/mobile/src/features/nutrition/meals/scale.ts` |
| The primitives of the destination | `apps/mobile/src/features/nutrition/meals/components.tsx` |
| The page and its two tabs | `apps/mobile/src/app/(tabs)/meals/index.tsx` |
| The panel of the two tabs | `apps/mobile/src/features/nutrition/components/meal-recommendation-panel.tsx` |
| The screen of the plan | `apps/mobile/src/features/nutrition/screens/nutrition-meal-plan-screen.tsx` |

### The rules the rebuild follows

- **No number is computed on the client.** The banner of "Bữa ăn hôm nay"
  and the card of the plan read the dashboard of the server
  (`useNutritionSummary`), which already carries the consumed amount, the
  target and the share of every macro. The progress bar draws the share the
  server sent; it never divides one number by another.
- **A quick filter never re-ranks a dish.** The server ranked the dishes; a
  filter only hides the dishes that do not carry the reason the user asked
  for. A filter that would hide every dish keeps them all, so the page is
  never empty without a reason.
- **The panel stays mounted across the two tabs.** The budget and the
  preparation time chosen in "Thiết lập bữa ăn" drive the dishes of
  "Bữa ăn hôm nay", so switching the tab never loses the setup.
- **The plan screen reuses the destinations that already exist.** The four
  shortcuts of the card of the day lead to the recommendations, to the plan,
  to the food library and to the meal history. The plan never grows a
  destination of its own.
- **The picture of a dish is an asset, not a measurement.** The bytes live in
  R2 and D1 keeps only the address of the object, so the library of the
  dishes stays a small table of rows. A dish without a picture is still a
  valid suggestion: the client draws a placeholder instead of a broken
  image, and the layout never waits for the picture to arrive.

## The pictures of the dishes (2026-11-24)

The suggested dishes are easier to choose when the user can see them, so
every dish of the curated library can carry a picture.

The bytes live in **R2**, not in D1: the picture of a dish is an asset of the
product and not a measurement of the user. The table of the catalog keeps the
address of the object and nothing else:

```text
apps/api/migrations/0024_aivo_meal_image.sql
```

| Column       | Meaning                                              |
| ------------ | ---------------------------------------------------- |
| `meal_id`    | The dish of the curated library, the primary key      |
| `object_key` | The name of the object inside the bucket of the media  |
| `public_url` | The public address the clients load                    |
| `media_type` | The media type of the picture, such as `image/webp`    |
| `width`      | The width of the picture, when it is known             |
| `height`     | The height of the picture, when it is known            |
| `created_at` | The day the picture was added to the catalog           |

The table is seeded by hand, one row per dish. The address is public and
carries no secret and no identifier of the user: a dish of the library is the
same picture for every user, so the picture never sits behind the session of
the API.

The service reads the pictures only for the dishes it actually shows, so a
request never loads the whole catalog:

```text
apps/api/src/features/nutrition/recommendation/recommendation.service.ts
```

The contract of the API carries the picture as a structured object, so the
clients never parse an address:

```text
packages/types/src/nutrition.ts   the type `MealImage`
packages/validation/src/responses.ts   the schema of the answer
```

Both clients draw the picture, and both fall back to a placeholder when the
dish has none:

```text
apps/mobile/src/features/nutrition/meals/components/meal-image.tsx
apps/web/src/features/nutrition/components/recommendation-card.tsx
```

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

## The photos of the meals

`GET /nutrition/meals/:id/photo` (`apps/api/src/features/nutrition/diary/meal.service.ts`).

The bytes of a photo live in R2, never in D1. The bucket has no public
domain, so a photo is only ever served by the API, which checks the session
and the ownership of the meal.

```text
scan (POST /nutrition/scans)
  → the photo is stored in R2 under meals/<user>/<scan>.<ext>
  → the key is stored in nutrition_scan.image_key
confirm (POST /nutrition/meals with a scanId)
  → the meal takes the key of the photo of its scan
  → the AI recalculates the nutrition from the photo, once
```

| Part | Where |
| ---- | ----- |
| The storage of the bytes | `scan/meal-photo.store.ts` → `R2MealPhotoStore` |
| The recalculation | `scan/meal-reestimation.provider.ts` |
| The task of the model | `NUTRITION.FOOD_IMAGE_REESTIMATION` (VISION tier) |
| The columns | `migrations/0019_aivo_meal_photo.sql` |

The lifecycle rule of the bucket deletes the objects after 30 days. D1 keeps
the key, so the diary and the reports never break: a meal whose photo is
gone shows a placeholder.

### The recalculation of the nutrition

The product owner decided on 2026-11-20 that the photo of a meal is the input
of the nutrition of the report. The model reads the photo again and gives the
nutrition of the foods it sees.

- It runs exactly once per meal, when the meal is logged. A meal is created
  exactly once.
- It is a paid feature (`NUTRITION_REPORT`), so the Free plan keeps its
  curated nutrition and never spends an inference.
- It does **not** reserve a unit of the daily quota. The photo was stored at
  scan time, and that storage already consumed the unit. A meal can only
  recalculate when its scan kept a photo, so the recalculations of a day
  never outnumber the photos of that day, and never exceed the daily limit.
- The answer is kept only when it could describe a real food
  (`isPlausibleReestimation`): the same bounds as the estimate of an unknown
  food.
- The estimate never replaces the nutrition of the meal. It is stored in
  `nutrition_meal.ai_nutrition`, next to the curated nutrition, and it is
  always shown as an estimate.
- A failed, refused or implausible answer leaves the meal with its curated
  nutrition and no estimate. The meal itself never fails because of it.

### The daily quota of the photos

The product owner decided on 2026-11-20 that a user stores at most five food
photos a day, and that the limit follows the plan.

| Plan | Photos a day | Window | Behaviour |
| ---- | ------------ | ------ | --------- |
| Free | 0 | `DAILY` | The photo is analysed and dropped. The scan still works. |
| Plus | 3 | `DAILY` | The photo is kept for 30 days. |
| Pro | 5 | `DAILY` | The photo is kept for 30 days. |

The limit is the daily number of **stored** photos, and it is the
`NUTRITION_REPORT` entitlement. The window is the UTC day, like every other
billing window, so the counter resets at midnight UTC.

The unit is reserved by `FoodScanService.reservePhotoQuota()`, **before** the
vision inference runs: a user who used up the quota never pays for an
analysis whose photo cannot be stored. The reservation is committed when the
object is stored in R2 and released when the upload fails, so a failing
bucket never costs the user a unit.

A plan that does not carry the feature does not reserve anything and does not
store anything, so the Free scan keeps working and costs no object of the
bucket.

When the quota is exhausted, the API answers `BILLING_QUOTA_EXCEEDED` (402).
The clients already build their upgrade prompt from that code, so the user
sees the paywall and not a generic error.

### The deviations from the specification

| Topic | Deviation |
| ----- | --------- |
| A number written by a model (2026-11-20) | The recalculation of the nutrition of a photo is the second place of the product where a model writes a number. It is guarded like the estimate of an unknown food: a plausibility check, and it never replaces the curated nutrition of the meal. |
| The retention of a photo (2026-11-20) | The specification said a photo is deleted with its meal. The product owner decided that the photo is kept for 30 days in R2 and that the food data stays in D1 forever, so the reports of the last month carry their photos. |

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
