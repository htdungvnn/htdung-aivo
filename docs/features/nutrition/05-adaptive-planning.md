> [AIVO Nutrition Feature](README.md) · Part 5 of 8 · [← Previous](04-price-data.md) · [Next →](06-model-evaluation.md)

# 46. Adaptive Planning

Adjustments should happen at sensible boundaries.

Possible:

```text
Next meal recommendation

Remaining daily targets

Tomorrow suggestion
```

Avoid:

```text
constant full-week regeneration
```

which can create instability and reduce user trust.

---

# 47. Food Search and Manual Entry

AI scan should not be the only path.

Provide:

```text
Scan food

Search food

Recent foods

Saved meals

Manual entry
```

Users must be able to correct AI failure.

---

# 48. Saved Meals

Common combinations can be saved.

Example:

```text
My usual breakfast

2 eggs
2 slices bread
banana
coffee
```

Then:

```text
Add again
```

This dramatically lowers tracking friction for repeat meals.

---

# 49. Recent Foods

Nutrition entry should prioritize likely foods.

Example:

```text
Recent

Cơm trắng
Trứng
Ức gà
Phở bò
Cà phê sữa
```

Avoid unnecessary AI inference when the user can select a recent known item instantly.

---

# 50. Recommendation Preference Learning

Capture explicit feedback:

```text
Like

Don't recommend

Too expensive

Too slow

Not available

Don't like this food
```

Do not infer sensitive dietary/health conditions from behavior.

Store explicit preference separately.

---

# 51. API Design

Suggested routes:

```text
POST /nutrition/scan
GET  /nutrition/scans/:id

POST /nutrition/meals
PUT  /nutrition/meals/:id
DELETE /nutrition/meals/:id

GET /nutrition/today
GET /nutrition/history

POST /nutrition/recommendations

POST /nutrition/meal-plans
GET  /nutrition/meal-plans/:id

POST /nutrition/meal-plans/:id/replace

POST /nutrition/meal-plans/:id/meals/:mealId/complete
```

Adapt routing to existing API conventions.

---

# 52. Scan API

Conceptual:

```http
POST /nutrition/scan
```

Input:

```json
{
  "imageId": "img_xxx",
  "mealType": "LUNCH"
}
```

Server:

```text
Authenticate
    ↓
Verify image ownership
    ↓
Vision inference
    ↓
Validate AI output
    ↓
Resolve nutrition candidates
    ↓
Calculate estimate
    ↓
Return analysis
```

---

# 53. Scan Response

Example:

```json
{
  "scanId": "scan_123",

  "status": "NEEDS_CONFIRMATION",

  "foods": [
    {
      "id": "candidate_1",
      "name": "Cơm trắng",
      "estimatedAmount": {
        "value": 180,
        "unit": "GRAM"
      },
      "confidence": "HIGH",
      "nutritionSource": "AIVO_CURATED"
    }
  ],

  "estimatedNutrition": {
    "calories": 720,
    "protein": 39,
    "carbohydrates": 82,
    "fat": 25
  }
}
```

The client must not treat scan completion as diary logging.

User confirmation occurs first.

---

# 54. Recommendation API

Conceptual:

```http
POST /nutrition/recommendations
```

Input:

```json
{
  "mealType": "DINNER",

  "budget": {
    "amount": 60000,
    "currency": "VND"
  },

  "maxTimeMinutes": 20
}
```

Server already knows:

```text
authenticated user
goal
nutrition targets
today's consumed nutrition
preferences
restrictions
```

Do not let client send authoritative target/macros for recommendation logic.

---

# 55. Meal Plan API

```http
POST /nutrition/meal-plans
```

Example:

```json
{
  "period": "WEEK",

  "budget": {
    "amount": 700000,
    "currency": "VND"
  },

  "weekdayMaxPreparationMinutes": 20,

  "weekendMaxPreparationMinutes": 45,

  "meals": ["BREAKFAST", "LUNCH", "DINNER"]
}
```

---

# 56. Data Architecture

Conceptual entities:

```text
Food

FoodNutrition

Recipe

RecipeIngredient

Meal

MealFood

NutritionTarget

FoodScan

FoodScanCandidate

MealRecommendation

MealPlan

MealPlanDay

MealPlanMeal

FoodPreference
```

Exact schema belongs in database design.

Do not collapse all nutrition data into one JSON column solely for implementation convenience.

---

# 57. AI Cache

The same image/result should not accidentally trigger repeated inference.

Use:

```text
scanId

image content hash

analysis status

model/version
```

where appropriate.

Retry-safe architecture:

```text
request
 ↓
existing completed scan?
 ↓
YES → return result

NO
 ↓
inference
```

Do not cache inference across different users unless privacy and equivalence are established.

---

# 58. AI Observability

Track:

```text
model

model version

latency

inference success/failure

fallback used

structured output failure

cost/usage signal

user correction rate
```

Do NOT log:

```text
raw sensitive image payload

unnecessary user profile data
```

User correction rate is especially valuable.

Example:

```text
AI predicted rice: 250g

User corrected:
180g
```

Aggregate corrections can expose weak food categories.

Do not train or reuse user data without an explicit product/privacy policy.

---

[AIVO Nutrition Feature](README.md) · Part 5 of 8 · [← Previous](04-price-data.md) · [Next →](06-model-evaluation.md)
