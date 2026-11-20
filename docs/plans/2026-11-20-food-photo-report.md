# Food photos in the periodic reports — design

> Date: 2026-11-20 · Branch: `feature/food-photo-report`
> Specification: [`docs/features/nutrition/`](../../features/nutrition/README.md),
> [`docs/features/subscription/`](../../features/subscription/README.md)

## 1. Intent

Today the photo of a scanned meal is **thrown away**. The API hashes it,
runs a vision model, stores the structured result and drops the bytes:

> "The image bytes themselves are never stored: only the hash and the
> analysis result are kept."
> — `apps/api/migrations/0003_aivo_nutrition.sql`

The owner wants the photo to become **input data of the periodic reports**:
the Web report pages and the weekly report page show the meals of the
period, and the mobile dish history shows the photo of every meal. The AI
recalculates the nutrition from the photo when the meal is logged, so the
report carries a number the user can trust.

## 2. Goals

1. The photo of a scanned meal is kept and shown on the Web report pages,
   on the weekly report page and in the mobile dish history.
2. The AI recalculates the nutrition of the meal **from the photo**, when the
   meal is logged. One recalculation per meal.
3. The photo is deleted after **one month**. The food names and the
   nutrition stay in D1 forever, so the diary and the reports never break.
4. The recalculation is a **subscription feature**: Plus and Pro carry it,
   Free does not.

## 3. Non-goals

- The recalculation never replaces the curated nutrition silently. It is an
  **estimate**, always marked, and it is dropped when it is implausible.
- The photo is never public. There is no public object URL.
- The recalculation is not a chat. It produces numbers, not sentences.
- No photo of a manually logged meal. A manual meal shows a placeholder.

## 4. Constraints

| Constraint | Consequence |
| ----------- | ----------- |
| `R2Bucket` in this Workers runtime has no `createPresignedUrl` | The photo is served by an **authenticated API route**, never by a public URL. This also satisfies §10 of the nutrition spec: *"do not expose predictable object URLs"*. |
| `packages/analytics` is the deterministic engine | Every number a user sees is computed there or comes from the curated library. The AI recalculation is the **same exception** the product owner already accepted for the food estimate (2026-11-18), guarded by a plausibility check. |
| A model never produces a number (`AGENTS.md`) | The recalculation reuses `isPlausibleEstimate` from `food-estimate.provider.ts`. An implausible answer is **dropped** and the curated value is kept. |
| The entitlement model is `limit` + `window` | A per-period quota cannot express "once per meal". The limit is enforced by the **flow itself**: the recalculation only runs in the meal-creation path, which runs once per meal. |

## 5. Approaches considered

### 5.1 Serving the photo to the clients

| Approach | Trade-off |
| -------- | --------- |
| **A. Authenticated API route streaming from R2** ✅ | One extra request per photo. The API checks the session and the ownership of the meal, then streams the object. No public URL ever exists. |
| B. Presigned R2 URL | Not available in this Workers runtime. A public URL would also leak the photo of a health record. |
| C. The base64 payload in D1 | Bloats SQLite, fights the §36 "delete the original" principle and makes the database the storage of photos. |

### 5.2 Deleting the photo after a month

| Approach | Trade-off |
| -------- | --------- |
| **A. R2 lifecycle rule** ✅ | `wrangler r2 bucket lifecycle add --expire-days 30`. Declarative, free, no code and no cron in the Worker. |
| B. A scheduled Worker that deletes the objects | More code, more moving parts, and the rule does exactly this. |
| C. Deleting the object in the request path | The photo would live until the next request of the user. Unpredictable. |

### 5.3 Enforcing the "one recalculation per meal"

| Approach | Trade-off |
| -------- | --------- |
| **A. The flow is the limit** ✅ | The recalculation only runs inside the meal-creation path. A meal is created once, so the recalculation runs once. No extra column and no extra quota. |
| B. A `report_used_at` column on the scan | Defensive, but the endpoint that would honour it does not exist, so the column would never be read. |
| C. A quota entry in the billing model | The quota model counts per period. "Once per meal" is not a period, so it would be a lie in the model. |

## 6. The design

### 6.0 The infrastructure, already in place

The bucket and its lifecycle rule were created through the Cloudflare API:

| Resource | Value |
| -------- | ----- |
| Bucket | `aivo-food-images` |
| Location | `APAC` |
| Storage class | `Standard` |
| Public domain | **disabled** — `r2.dev` is off, so the photo has no public URL |
| Lifecycle rule | `expire-food-photos`, enabled, every object deleted after `2592000` seconds (30 days) |

The Worker binds the bucket as `FOOD_IMAGES` in `apps/api/wrangler.jsonc`. The
preview environment deliberately inherits no bucket, exactly like it inherits
no database and no email binding.

### 6.1 The flow

```
User takes a photo
   ↓
POST /nutrition/scans (multipart)
   ↓
The API hashes the image → the same photo returns the stored scan, no model
   ↓
The API uploads the photo to R2 under "user/<userId>/<scanId>.<ext>"
   ↓
The vision model names the foods and the portions   (NUTRITION.FOOD_IMAGE_RECOGNITION)
   ↓
The curated library, then the shared estimates, then the estimator
   ↓
The scan waits for the confirmation of the user
   ↓
POST /nutrition/meals (scanId + the foods the user confirmed)
   ↓
The API reads the photo back from R2
   ↓
The AI recalculates the nutrition of the foods    (NUTRITION.FOOD_IMAGE_REESTIMATION)
   ↓
The plausibility check drops an implausible answer
   ↓
The meal is stored in D1 with the recalculated nutrition, marked as an estimate
```

### 6.2 The data

**R2** — bucket `aivo-food-images`, one lifecycle rule that expires every
object after 30 days.

**D1** — no new table. The scan and the meal each gain columns:

```sql
ALTER TABLE "nutrition_scan" ADD COLUMN "image_key" text;

ALTER TABLE "nutrition_meal" ADD COLUMN "photo_key" text;
ALTER TABLE "nutrition_meal" ADD COLUMN "media_type" text;
ALTER TABLE "nutrition_meal" ADD COLUMN "ai_nutrition" text;
```

The photo is uploaded when the scan is analysed, before the meal exists: the
user confirms the scan in a second step, and the meal takes the key of the
photo of its scan. The object is never moved.

The tables are not rebuilt. A rebuild of `nutrition_meal` would drop the
table, and SQLite would cascade the delete to `nutrition_meal_food` and null
the `completed_meal_id` of `nutrition_meal_plan`.

The `photo_key` stays in D1 after the object is deleted. The photo is then
gone and the column says where it used to be, so the client shows the
placeholder instead of a broken image.

### 6.3 The entitlement

A new `SubscriptionFeature`: `NUTRITION_REPORT`.

| Plan | Enabled | Limit | Window |
| ---- | ------- | ----- | ------ |
| Free | no | `null` | `DAILY` |
| Plus | yes | 3 | `DAILY` |
| Pro | yes | 5 | `DAILY` |

The limit is the daily number of **stored** photos (decision of
2026-11-20: "daily max 5 picture"). The window is the UTC day, like every
other billing window.

The unit is reserved by the scan, **before** the vision inference runs: a
user who used up the quota never pays for an analysis whose photo cannot be
stored. The reservation is committed when the object is stored in R2 and
released when the upload fails.

The recalculation at the confirmation of the meal does **not** reserve a
second unit: the photo was stored at scan time, and that storage already
consumed the unit. A meal only recalculates when its scan kept a photo, so
the recalculations of a day never outnumber the photos of that day.

The Free plan keeps its food scan: the photo is analysed and dropped, so no
object of the bucket is paid for and the scan still works.

When the quota is exhausted, the API answers `BILLING_QUOTA_EXCEEDED` (402),
which the clients already turn into their upgrade prompt.

### 6.4 The AI task

A new task in `packages/ai/src/policy.ts`:

```ts
"NUTRITION.FOOD_IMAGE_REESTIMATION": {
  tier: "VISION",
  maxAttempts: 2,
  budget: "MEDIUM",
},
```

The prompt asks for the nutrition of the foods of the photo, per 100 g and
per portion, and for nothing else. The answer is parsed against a Zod
schema, exactly like the other AI answers.

The plausibility check is the existing `isPlausibleEstimate`: no negative
value, at most 900 kcal and 100 g of macronutrients per 100 g, a serving
between 1 g and 1.5 kg, and an energy within 25 % (at least 40 kcal) of
`4 × protein + 4 × carbohydrates + 9 × fat`. **An implausible answer is
dropped and the curated nutrition is kept.**

### 6.5 The API

| Route | What it does |
| ----- | ------------ |
| `POST /nutrition/scans` | Uploads the photo to R2 and stores the key on the scan. |
| `POST /nutrition/meals` | Reads the photo back, runs the recalculation, stores the result. |
| `GET /nutrition/meals/:id/photo` | Streams the photo of a meal of the signed in user. Answers `404` when the object is gone. |

The photo route checks the session **and** the ownership of the meal. A
photo is health data: it may contain a face, a receipt or a screen.

### 6.6 The clients

**Web** — the report screen (`/progress/reports`) and the weekly report
screen (`/progress/reports/weekly`) show the photos of the meals of the
period.

**Mobile** — the dish history shows the photo of every meal. A manual meal
shows a neutral placeholder, because the meal exists without a photo.

**i18n** — the new keys live in `packages/i18n/src/dictionaries/nutrition.ts`,
in Vietnamese and in English.

## 7. What the builder still has to decide

Nothing that changes the product. The remaining calls are mechanical:

- The exact key layout in R2. The design says `user/<userId>/<scanId>.<ext>`.
- The name of the media type column and the exact wording of the new
  i18n keys.

## 8. Risks

| Risk | Severity | Mitigation |
| ---- | -------- | ---------- |
| The recalculation is a **second vision inference per meal**, roughly doubling the AI cost of a scan. | Medium | It is a Plus/Pro feature. The cost is watched against the 75 % margin target of §37. |
| The bucket must exist in the Cloudflare account before the Worker can bind it. | ~~Medium~~ | **Done.** The bucket `aivo-food-images` exists and its lifecycle rule deletes every object after 30 days. |
| A photo may contain a face, a receipt or a screen. | High | The photo is never public. The route checks the session and the ownership. The row is deleted with the user. |
| The photo is deleted after 30 days while the report page may still show the period. | Low | The client shows the placeholder when the object is gone. The nutrition of the meal is never affected. |
| The AI writes a number. | Medium | The plausibility check drops an implausible answer. The result is marked as an estimate and never overwrites the curated value without being marked. |
