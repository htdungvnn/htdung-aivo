> [AIVO Nutrition Feature](README.md) · Part 2 of 8 · [← Previous](01-product-goals.md) · [Next →](03-daily-nutrition.md)

# 13. AI Model Strategy

Priorities:

```text
Accuracy
Structured output reliability
Vietnamese food recognition
Latency
Cost
```

Model selection must be benchmark driven.

Do not select a model purely because it has the largest parameter count.

Create a representative evaluation dataset containing:

```text
Vietnamese meals
Home-cooked meals
Restaurant meals
Mixed dishes
Single foods
Drinks
Packaged foods
Poor lighting
Multiple dishes
Partial portions
```

Example foods:

```text
Phở bò

Cơm tấm

Bún bò

Bánh mì

Cơm gà

Bún thịt nướng

Gỏi cuốn

Cá kho

Canh chua

Cơm nhà

Cà phê sữa

Trà sữa
```

Measure:

```text
Food identification accuracy

Ingredient identification accuracy

Portion estimation error

Structured-output success rate

Latency

Cost / scan
```

Choose the cheapest model meeting AIVO's required quality threshold.

---

# 14. Model Routing

Do not necessarily use one expensive model for every scan.

Recommended architecture:

```text
Input Image
    ↓
Default Vision Model
    ↓
Confidence acceptable?
   / \
 YES  NO
 |     |
 ↓     ↓
Return   Stronger Model
          ↓
        Result
```

Model tiers:

```text
FAST / CHEAP

STANDARD

FALLBACK
```

Exact models belong in configuration rather than domain code. Since the AI
routing of AIVO is implemented, the nutrition no longer names a model at all:
it asks the router for the `VISION` tier, and the router resolves the cheapest
vision model that satisfies the request.

The manual override lives in the bindings of the Worker:

```text
AI_MODEL_VISION_1
AI_MODEL_VISION_2
```

This enables model updates without deployments when configuration management permits.

---

# 15. AI Cost Control

Nutrition AI must be cost-aware.

Use:

```text
image resize/compression

bounded output

structured schema

short prompts

minimal retries

confidence-based fallback

result caching where safe

duplicate request protection
```

Do not send:

```text
full user history
entire meal plan
large unrelated profile
conversation history
```

with every food scan.

Send only the context needed for the task.

---

# 16. Vision Output

AI must return structured data.

Conceptual output:

```json
{
  "foods": [
    {
      "name": "grilled pork",
      "localName": "sườn nướng",
      "estimatedAmount": {
        "value": 120,
        "unit": "g"
      },
      "confidence": 0.89
    },
    {
      "name": "steamed rice",
      "localName": "cơm trắng",
      "estimatedAmount": {
        "value": 180,
        "unit": "g"
      },
      "confidence": 0.84
    }
  ],
  "mealConfidence": 0.86
}
```

Do not allow free-form model prose to become the application contract.

Validate AI output with a schema.

---

# 17. Confidence

Each AI inference should expose confidence where supported or derive a product-level confidence classification from available evidence.

UI categories:

```text
High confidence

Needs review

Unable to estimate
```

Avoid showing meaningless precision such as:

```text
87.3481%
```

to end users.

Suggested UI:

```text
Looks like:

Cơm tấm sườn

Please check the portions below.
```

---

# 18. Analysis UI

Example:

```text
┌──────────────────────────────────┐
│ ←                                │
│                                  │
│ [ Food photo ]                   │
│                                  │
│ AIVO found                       │
│                                  │
│ Cơm trắng                        │
│ 180 g                   Edit     │
│                                  │
│ Sườn nướng                       │
│ 120 g                   Edit     │
│                                  │
│ Trứng                            │
│ 1                       Edit     │
│                                  │
│ Dưa leo                          │
│ 40 g                    Edit     │
│                                  │
│ Estimated                       │
│                                  │
│ ~720 kcal                        │
│                                  │
│ Protein        39g               │
│ Carbs          82g               │
│ Fat            25g               │
│                                  │
│ This is an estimate.             │
│ Check the portions before saving.│
│                                  │
│ [ Add to today ]                 │
└──────────────────────────────────┘
```

---

# 19. User Confirmation

User must be able to:

```text
change food

change portion

remove food

add missing food

change units
```

Example:

```text
Sườn nướng

AI estimate:

120 g

[-] 120 g [+]

[ Looks right ]
```

Final nutrition should be recalculated after edits.

---

# 20. Portion Estimation

Image-only portion estimation has inherent uncertainty.

AIVO must not imply exact gram measurement from a single image.

Use wording:

```text
Estimated portion
```

rather than:

```text
Exact weight
```

For ambiguous meals, ask a lightweight follow-up.

Example:

```text
How large was the bowl?

○ Small
○ Medium
○ Large
```

or:

```text
Was this about one cup of rice?
```

Use follow-ups only when they materially improve the estimate.

---

# 21. Nutrition Data Resolution

Recommended resolution priority:

```text
1. Verified food/nutrition database

2. AIVO curated Vietnamese food data

3. User-defined food

4. AI estimate when verified nutrition data
   cannot be resolved
```

Store provenance.

Example:

```ts
type NutritionSource =
  "VERIFIED_DATABASE" | "AIVO_CURATED" | "USER_ENTERED" | "AI_ESTIMATED";
```

Users should be able to understand when data is estimated.

---

# 22. Meal Record

Conceptual:

```ts
type Meal = {
  id: string;

  userId: string;

  type: "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK";

  consumedAt: string;

  foods: MealFood[];

  nutrition: NutritionSummary;

  source: "SCAN" | "MANUAL" | "MEAL_PLAN";

  imageId?: string;

  createdAt: string;
};
```

---

[AIVO Nutrition Feature](README.md) · Part 2 of 8 · [← Previous](01-product-goals.md) · [Next →](03-daily-nutrition.md)
