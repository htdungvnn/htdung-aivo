> [AIVO Nutrition Feature](README.md) · Part 7 of 8 · [← Previous](06-model-evaluation.md) · [Next →](08-out-of-scope.md)

# 73. Analytics

Useful events:

```text
nutrition_scan_started

nutrition_scan_completed

nutrition_scan_failed

nutrition_scan_corrected

meal_logged

recommendation_requested

recommendation_selected

recommendation_rejected

meal_plan_created

meal_plan_meal_replaced

planned_meal_completed
```

Do not send raw food photos or sensitive health data into generic analytics.

---

# 74. Testing

## Vision Provider

Test:

```text
valid structured output

invalid model output

timeout

provider error

fallback routing

schema rejection

duplicate request
```

Do not rely only on live model calls in CI.

Use recorded/mocked provider contracts for deterministic tests.

---

# 75. Nutrition Calculation Tests

Test:

```text
multiple foods

portion changes

meal totals

daily totals

edit meal

delete meal

unit conversion

target comparison
```

Use deterministic expected values.

---

# 76. Recommendation Tests

Test:

```text
budget filtering

time filtering

diet restrictions

nutrition fit

preference ranking

no valid candidate

meal replacement
```

Hard constraints must have explicit tests.

---

# 77. Meal Plan Tests

Test:

```text
daily target aggregation

weekly budgeting

meal repetition

replacement

completion

changed actual meal

idempotent creation/retry
```

---

# 78. Web E2E

Use Playwright for:

```text
Nutrition
→ upload food image
→ analysis
→ edit portion
→ confirm
→ meal appears in Today
```

and:

```text
Recommendation
→ budget
→ time
→ results
→ select meal
```

and:

```text
Meal Plan
→ configure week
→ generate
→ replace meal
→ save
```

---

# 79. Mobile Verification

Verify on supported development devices:

```text
camera permission

camera capture

gallery selection

image upload

background/foreground transition

slow network

failed upload

scan results

portion editing

meal logging
```

Test both:

```text
iOS
Android
```

before production release.

---

# 80. Suggested Backend Structure

```text
apps/api/src/features/nutrition/
├── nutrition.routes.ts
├── nutrition.schemas.ts
├── nutrition.types.ts
│
├── scan/
│   ├── food-scan.service.ts
│   ├── food-vision.provider.ts
│   └── food-scan.repository.ts
│
├── food/
│   ├── food.service.ts
│   └── food.repository.ts
│
├── diary/
│   ├── meal.service.ts
│   └── meal.repository.ts
│
├── recommendation/
│   ├── recommendation.service.ts
│   ├── recommendation-ranking.ts
│   └── recommendation.repository.ts
│
└── planning/
    ├── meal-plan.service.ts
    ├── meal-plan-optimizer.ts
    └── meal-plan.repository.ts
```

Adapt to existing architecture.

---

# 81. Suggested Mobile Structure

```text
apps/mobile/src/features/nutrition/
├── screens/
│   ├── nutrition-home/
│   ├── food-scan/
│   ├── scan-result/
│   ├── recommendation/
│   └── meal-plan/
│
├── components/
├── hooks/
├── api/
├── camera/
└── nutrition.types.ts
```

Follow existing Expo routing conventions.

---

# 82. Model Provider Boundary

Recommended:

```text
Domain
   ↓
NutritionVisionProvider
   ↓
Cloudflare Workers AI Adapter
```

Never:

```text
React component
   ↓
Cloudflare Workers AI
```

and never:

```text
Mobile
   ↓
AI API directly
```

AI credentials and provider logic are server-side only.

---

# 83. Cloudflare Architecture

Conceptually:

```text
Expo / Web
      ↓
Hono Worker
      │
      ├── Database
      │
      ├── R2
      │     └── temporary food image
      │
      └── Workers AI
              ↓
          Vision Model
```

Use actual project storage/database bindings once selected by AIVO architecture.

Do not introduce D1/KV/R2 merely because Cloudflare provides them.

R2 is recommended only if image object storage is actually required.

---

# 84. Current Workers AI Cost Strategy

Model selection must be evaluated against the current Cloudflare catalog.

At implementation time:

```text
1. Query current Cloudflare Workers AI models.

2. Filter for required image/vision capability.

3. Benchmark Vietnamese food recognition.

4. Measure structured output reliability.

5. Calculate cost per scan.

6. Select the cheapest model meeting quality requirements.

7. Configure fallback model separately.
```

Do not permanently encode today's "best" model in this specification.

---

# 85. MVP Scope

Nutrition MVP:

```text
Nutrition Home

Daily calorie/macronutrient view

Food photo capture/upload

Vision food identification

AI portion estimate

User correction

Nutrition calculation

Meal logging

Recent meals

Goal-aware recommendations

Budget filter

Time filter

Daily meal planning

Basic weekly meal planning
```

---

# 86. Phase 2

Potential later features:

```text
barcode scanning

restaurant integration

merchant prices

grocery list

recipe generation

family meal planning

receipt parsing

voice food logging

wearable integration

advanced micronutrients

restaurant/menu photo analysis
```

Do not add them to MVP unless separately approved.

---

[AIVO Nutrition Feature](README.md) · Part 7 of 8 · [← Previous](06-model-evaluation.md) · [Next →](08-out-of-scope.md)
