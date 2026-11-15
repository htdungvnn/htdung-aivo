# AIVO Nutrition Feature

> Status: Implemented
> The endpoints the Worker serves: [`docs/features/api-reference.md`](./api-reference.md#61-the-endpoints-of-the-api)

## 1. Overview

AIVO Nutrition helps users understand what they eat and make better food decisions without requiring tedious manual calorie tracking.

The feature combines:

1. Food photo capture
2. AI food recognition
3. Nutrition estimation
4. Manual confirmation and correction
5. Daily nutrition tracking
6. Meal recommendations
7. Budget-aware recommendations
8. Time-aware recommendations
9. Goal-aware recommendations
10. Personalized meal planning

Core experience:

```text
Capture Food
     ↓
AI Understands Meal
     ↓
Estimate Foods + Portions
     ↓
User Confirms
     ↓
Calculate Nutrition
     ↓
Add to Daily Diary
     ↓
Compare Against Daily Target
     ↓
Recommend Next Meal
```

Meal planning:

```text
User Goal
+
Nutrition Target
+
Food Preferences
+
Budget
+
Available Time
+
Vietnamese Food Context
        ↓
AIVO Meal Planner
        ↓
Daily / Weekly Meal Plan
```

Supported clients:

```text
apps/mobile
apps/web
```

Primary experience:

```text
apps/mobile
```

Backend:

```text
apps/api
Hono
Cloudflare Workers
```

AI inference:

```text
Cloudflare Workers AI
```

---

# 2. Product Goals

AIVO Nutrition should answer four everyday questions:

```text
1. What am I eating?

2. Roughly how much nutrition does it contain?

3. What should I eat next to stay near my goal?

4. What can I realistically eat given my budget and time?
```

The product should reduce the friction of traditional calorie tracking.

Instead of:

```text
Search food
→ find database entry
→ enter grams
→ calculate serving
→ add food
→ repeat for every item
```

AIVO should support:

```text
Take photo
→ AI estimates meal
→ confirm/edit
→ save
```

---

# 3. Design Principles

Nutrition should feel:

```text
Fast
Practical
Vietnam-first
Goal-aware
Budget-aware
Time-aware
Transparent
Editable
```

Do not present AI estimates as exact measurements.

Always distinguish:

```text
AI estimated
```

from:

```text
User confirmed
```

and where available:

```text
Verified nutrition source
```

---

# 4. Primary Navigation

Suggested navigation:

```text
Nutrition

├── Today
├── Scan
├── Recommendations
├── Meal Plan
└── History
```

Mobile bottom/navigation placement must follow the overall AIVO navigation architecture.

The most important quick action is:

```text
Scan food
```

---

# 5. Nutrition Home

Example:

```text
┌──────────────────────────────────┐
│ Nutrition                        │
│                                  │
│ TODAY                            │
│                                  │
│        1,420                     │
│     / 1,840 kcal                 │
│                                  │
│ ██████████████░░░░               │
│                                  │
│ Protein                          │
│ 92 / 120g                        │
│ ███████████████░░                │
│                                  │
│ Carbs                            │
│ 154 / 210g                       │
│ █████████████░░░░                │
│                                  │
│ Fat                              │
│ 44 / 60g                         │
│ ██████████████░░                 │
│                                  │
│ ┌──────────────────────────────┐ │
│ │ 📷 Scan my food             │ │
│ └──────────────────────────────┘ │
│                                  │
│ Breakfast             420 kcal   │
│ Lunch                 650 kcal   │
│ Snack                 350 kcal   │
│                                  │
│ + Add manually                   │
└──────────────────────────────────┘
```

Do not reward users purely for eating fewer calories.

The interface should reflect progress toward appropriate targets rather than treating lower intake as universally better.

---

# 6. Nutrition Targets

Nutrition targets come from AIVO Plan Generation.

Conceptual targets:

```ts
type NutritionTarget = {
  calories?: number;

  proteinGrams?: number;
  carbohydrateGrams?: number;
  fatGrams?: number;

  fiberGrams?: number;

  effectiveDate: string;
};
```

Targets may depend on:

```text
Goal
Body profile
Activity
Training
Preferences
Plan phase
```

Nutrition UI should not independently calculate or override targets.

Boundary:

```text
Plan Engine
    ↓
Nutrition Target
    ↓
Nutrition Feature
```

---

# 7. Food Capture

Primary CTA:

```text
Scan my food
```

Flow:

```text
Nutrition
   ↓
Scan food
   ↓
Camera
   ↓
Capture
   ↓
Review image
   ↓
Analyze meal
```

Actions:

```text
Take photo

Choose from gallery

Retake
```

Optional future:

```text
Barcode
Receipt
Restaurant menu
```

These are not required for MVP.

---

# 8. Capture Guidance

Food recognition quality depends heavily on image quality.

Before capture, show subtle guidance:

```text
Get the whole meal in frame.
```

Optional tips:

```text
Use good lighting.

Photograph from above when possible.

Keep dishes visible.

Include the whole plate.
```

Do not make users complete a tutorial every time.

Show guidance only when useful.

---

# 9. Food Image Upload

Recommended backend flow:

```text
Mobile
   ↓
Request secure upload
   ↓
Upload compressed image
   ↓
R2
   ↓
Nutrition analysis request
```

Do not send unnecessary full-resolution camera images to AI inference.

Client should:

```text
correct orientation
resize if appropriate
compress
remove unnecessary metadata
```

Avoid retaining EXIF location metadata.

Nutrition images are user data.

Retention policy must be explicit.

---

# 10. Food Image Privacy

Food photos may accidentally contain:

```text
faces
documents
addresses
screens
other personal information
```

Therefore:

```text
do not make images public

do not expose predictable object URLs

do not log original image payload

strip unnecessary metadata

restrict object access

define retention policy
```

If permanent food-photo history is not required:

```text
temporary image
→ analyze
→ optionally delete after processing
```

should be preferred.

---

# 11. Food Analysis Architecture

Recommended design:

```text
Image
  ↓
Vision Model
  ↓
Structured Food Candidates
  ↓
Portion Estimation
  ↓
Nutrition Resolution
  ↓
Confidence Assessment
  ↓
User Confirmation
  ↓
Final Nutrition Record
```

Important separation:

```text
Vision Model
≠
Nutrition Database
```

The vision model identifies:

```text
what appears to be present
```

It should not be the sole authority for nutrition facts.

---

# 12. Cloudflare Workers AI

Use:

```text
Cloudflare Workers AI
```

for AI inference.

Do NOT hardcode a permanent model directly throughout business logic.

Use:

```text
NutritionVisionProvider
```

Example:

```ts
interface NutritionVisionProvider {
  analyzeFoodImage(image: FoodImage): Promise<FoodVisionResult>;
}
```

Cloudflare implementation:

```text
CloudflareNutritionVisionProvider
```

This allows model replacement without rewriting the Nutrition domain.

---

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

# 23. Daily Nutrition

Aggregate meals by user's local date.

```text
Breakfast
+
Lunch
+
Dinner
+
Snack
    ↓
Daily Nutrition
```

Example:

```ts
type DailyNutrition = {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  fiber?: number;
};
```

Do not double-count edited/deleted meals.

---

# 24. Nutrition Progress

Example:

```text
TODAY

Calories

1,420 / 1,840
██████████████░░░


Protein

92 / 120 g
███████████████░


Carbs

154 / 210 g
████████████░░░░


Fat

44 / 60 g
██████████████░░
```

For a remaining target:

```text
~420 kcal remaining

Protein
~28 g remaining
```

Do not encourage users to consume inappropriate amounts solely to perfectly match a numerical target.

---

# 25. Meal Recommendation

AIVO recommendation should answer:

```text
What should I eat next?
```

Input:

```text
Nutrition remaining
+
Goal
+
Meal type
+
Food preference
+
Dietary restrictions
+
Budget
+
Available time
+
Location/context if explicitly supplied
```

Output:

```text
Ranked meal recommendations
```

---

# 26. Recommendation Constraints

User should be able to specify:

```text
Budget

Time

Meal type

Cooking vs buying

Food preferences
```

Example:

```text
Budget:

[ <50k ]
[ 50-100k ]
[ 100-150k ]
[ Any ]


Time:

[ <10 min ]
[ <20 min ]
[ <30 min ]
[ Any ]


Type:

[ Cook ]
[ Buy ]
[ Either ]
```

Currency for Vietnam:

```text
VND
```

---

# 27. Recommendation Example

User context:

```text
Goal
Lose fat

Remaining
420 kcal

Protein remaining
30 g

Budget
≤ 60,000 VND

Available time
15 minutes

Preference
Vietnamese food
```

AIVO could rank candidates conceptually:

```text
1. Chicken rice bowl

~410 kcal
~35g protein
~55,000 VND
~10 min


2. Chicken bánh mì with adjusted filling

~390 kcal
~28g protein
~40,000 VND
~5 min


3. Eggs + rice + vegetables

~420 kcal
~27g protein
~35,000 VND
~15 min
```

These values must come from real food data/recipe calculation.

Do not invent nutritional values or current restaurant prices.

---

# 28. Recommendation Ranking

Recommendation is a constrained ranking problem.

Conceptual scoring:

```text
Nutrition Fit
      +
Goal Fit
      +
Preference Fit
      +
Budget Fit
      +
Time Fit
      +
Variety
      ↓
Recommendation Score
```

Hard constraints:

```text
allergies

dietary exclusions

required budget ceiling where supplied
```

Soft constraints:

```text
macro closeness

preference

variety

cooking time
```

Do not let an LLM independently decide whether allergy restrictions can be ignored.

---

# 29. Recommendation Architecture

Prefer:

```text
Candidate Retrieval
      ↓
Hard Constraint Filter
      ↓
Nutrition Calculation
      ↓
Deterministic Ranking
      ↓
AI Explanation
```

rather than:

```text
LLM
 ↓
invent meal
 ↓
invent nutrition
 ↓
invent price
```

AI should improve:

```text
understanding
personalization
explanation
```

Deterministic services should enforce:

```text
nutrition values
allergy exclusions
budget
time
```

where reliable structured data exists.

---

# 30. Recommendation UI

Example:

```text
┌─────────────────────────────────┐
│ What should I eat?              │
│                                 │
│ You have about                  │
│                                 │
│ 420 kcal                        │
│ 28g protein                     │
│                                 │
│ Budget                          │
│ [ ≤ 60k ]                       │
│                                 │
│ Time                            │
│ [ ≤ 15 min ]                    │
│                                 │
│ ─────────────────────────────── │
│                                 │
│ BEST MATCH                      │
│                                 │
│ Chicken rice bowl               │
│                                 │
│ ~410 kcal    35g protein        │
│                                 │
│ Estimated cost                  │
│ ~55k                            │
│                                 │
│ ~10 min                         │
│                                 │
│ [ View meal ]                   │
│                                 │
│ ─────────────────────────────── │
│                                 │
│ Bánh mì                         │
│                                 │
│ ~390 kcal                       │
│ ~28g protein                    │
│                                 │
└─────────────────────────────────┘
```

Label estimated cost explicitly when it is not a verified current price.

---

# 31. Recommendation Reasons

AIVO should explain recommendations briefly.

Example:

```text
Why this fits today

✓ High protein

✓ Fits your remaining calories

✓ Under your selected budget

✓ Ready in ~10 minutes
```

Avoid opaque:

```text
AI recommends this.
```

---

# 32. Budget Model

Budget can exist at several levels:

```text
Per meal

Per day

Per week
```

MVP should start with:

```text
Per meal
```

and optionally:

```text
Daily budget
```

Weekly budget belongs naturally in Meal Planning.

---

# 33. Price Data

Price is inherently variable.

Distinguish:

```text
Verified/current merchant price

Recipe ingredient estimate

User-entered price

Historical estimate

AI estimate
```

Do not present model-generated prices as factual merchant prices.

Store:

```text
price
currency
source
observedAt
```

when price data exists.

---

# 34. Time Model

Meal time should distinguish:

```text
Preparation time

Cooking time

Total time

Purchase/wait time if known
```

For recommendations, use:

```text
total time
```

as the main matching constraint.

---

# 35. Meal Planning

AIVO should support:

```text
Daily Meal Plan

Weekly Meal Plan
```

Primary product value:

```text
Plan meals before hunger forces a random decision.
```

---

# 36. Meal Planning Inputs

Use existing profile information first.

Do not ask again unnecessarily.

Inputs:

```text
Nutrition target

Goal

Diet preferences

Dietary restrictions

Food context

Meals per day

Cooking preference

Budget

Available cooking time

Schedule

Previously liked meals

Previously rejected meals
```

---

# 37. Meal Planning Setup

Example:

```text
Plan my week
```

Screen:

```text
┌─────────────────────────────────┐
│ Plan your meals                 │
│                                 │
│ Budget                          │
│                                 │
│ 700,000 VND / week              │
│                                 │
│ Meals                           │
│                                 │
│ Breakfast ✓                     │
│ Lunch     ✓                     │
│ Dinner    ✓                     │
│                                 │
│ Cooking time                    │
│                                 │
│ Weekday                         │
│ ≤ 20 min                        │
│                                 │
│ Weekend                         │
│ ≤ 45 min                        │
│                                 │
│ Preference                      │
│                                 │
│ Vietnamese-first                │
│                                 │
│ [ Build my meal plan ]          │
└─────────────────────────────────┘
```

---

# 38. Weekly Meal Plan

Example:

```text
MONDAY

Breakfast
Eggs + bánh mì + fruit

Lunch
Chicken rice bowl

Dinner
Fish + rice + vegetables


TUESDAY

Breakfast
Oats + yogurt + banana

Lunch
Bún thịt nướng

Dinner
Chicken + vegetable soup + rice
```

Each meal shows:

```text
Calories

Protein

Estimated cost

Preparation time
```

Only when supported by underlying structured data.

---

# 39. Daily Plan Summary

Example:

```text
MONDAY

Calories
1,820 / 1,840

Protein
121 / 120g

Estimated cost
~95,000 VND

Cooking time
~35 minutes
```

Macro targets should be treated as practical targets/ranges where the planning model supports this, not as a requirement for exact mathematical equality.

---

# 40. Plan Optimization

Meal planning is a constraint optimization problem.

Conceptual objective:

```text
Minimize:

nutrition deviation
+
budget deviation
+
prep-time deviation
+
repetition
+
preference mismatch
```

Subject to:

```text
dietary restrictions

allergy constraints

available recipes

meal schedule
```

Do not ask an LLM to solve all constraints only through natural-language prompting.

Use deterministic constraint checking around AI-generated or AI-ranked candidates.

---

# 41. AI Role in Meal Planning

AI is useful for:

```text
interpreting preferences

creating candidate meal combinations

explaining recommendations

creating substitutions

understanding natural-language requests

recognizing food from images
```

Deterministic code should validate:

```text
nutrition totals

budget

time

dietary restrictions

duplicate meals

plan constraints
```

---

# 42. Meal Replacement

User can select:

```text
Replace
```

Then choose reason:

```text
Too expensive

Too much cooking

I don't like this

Ingredients unavailable

I ate this recently

Something else
```

The reason becomes a recommendation signal.

Replacement must continue satisfying hard constraints.

---

# 43. Swap Example

```text
Chicken rice bowl
       ↓
Replace
       ↓

Why?

[ Too expensive ]

       ↓

Alternative

Egg + tofu rice bowl

Similar protein target
Lower estimated cost
~15 min
```

Do not claim nutritional equivalence unless calculated from structured food data.

---

# 44. Meal Completion

From meal plan:

```text
Mark as eaten
```

Flow:

```text
Planned Meal
    ↓
Did you eat what was planned?

YES
 ↓
Add plan nutrition to diary

CHANGED
 ↓
Edit / scan actual meal
```

The diary should reflect:

```text
actual consumption
```

not merely planned meals.

---

# 45. Scan + Meal Plan Integration

If user planned:

```text
Chicken rice
```

but scans:

```text
Phở bò
```

AIVO should:

```text
log actual meal
      ↓
recalculate today's remaining nutrition
      ↓
adjust later recommendations
```

Example:

```text
Lunch changed.

You have slightly less protein remaining today.

I've updated your dinner suggestions.
```

Do not automatically rewrite the user's entire weekly plan after every small deviation unless product rules call for it.

---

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

# 59. Model Evaluation

Create an offline benchmark before declaring a production model.

Recommended evaluation set:

```text
100-500 representative images for MVP benchmarking
```

Include:

```text
Vietnamese food

mixed plates

soups

drinks

multiple dishes

different lighting

takeaway containers

partial meals

restaurant dishes
```

Metrics:

```text
Top-level dish accuracy

Ingredient precision

Ingredient recall

Portion error

Macro error after nutrition resolution

Structured JSON success

P50 latency

P95 latency

Average AI cost / scan
```

The exact acceptance threshold must be decided from product testing rather than guessed inside implementation.

---

# 60. Model Selection Configuration

Model configuration should be centralized.

Conceptual:

```ts
type NutritionAIConfig = {
  visionFastModel: string;

  visionStandardModel: string;

  visionFallbackModel?: string;

  recommendationModel: string;

  confidenceThreshold: number;
};
```

Do not put model IDs across routes/services.

---

# 61. Cost Budget

Track a product-level metric:

```text
AI cost / active nutrition user / month
```

and:

```text
AI cost / scan

AI cost / meal plan

AI cost / recommendation
```

The cheapest system is often:

```text
Deterministic code
+
small targeted AI calls
```

rather than:

```text
one large AI call for everything
```

---

# 62. Recommendation AI

Recommendation does not always need vision.

Use the cheapest adequate text model for:

```text
natural-language understanding

candidate explanation

meal substitutions
```

but keep deterministic ranking for structured constraints.

Model choice must follow current Cloudflare benchmark + pricing rather than this feature document.

---

# 63. Safety

Nutrition is health-related.

AIVO must not:

```text
diagnose nutritional deficiency

diagnose eating disorders

prescribe treatment

tell users to ignore medical instructions

claim food-photo estimates are clinically accurate
```

For users with medical dietary requirements:

```text
AIVO recommendations are general wellness guidance.
```

The product should direct users toward appropriate professional guidance when medical nutrition management is required.

---

# 64. Extreme Targets

Plan generation must protect against obviously unsafe or unsupported product requests.

Do not allow the LLM to decide safety boundaries dynamically.

Safety limits belong in:

```text
validated product/domain rules
```

not in prompt wording alone.

If a requested goal falls outside supported planning rules:

```text
do not generate aggressive targets
```

Return an appropriate safe product state.

---

# 65. UI Design

Use the AIVO design system:

```text
Background       #F7F8F3

Surface          #FFFFFF

Primary          #173B32

Accent           #B7F34A

Text             #14201C

Muted            #66736D

Soft Green       #E7F3E6
```

Nutrition UI should feel:

```text
food-first

simple

positive

non-judgmental
```

Avoid aggressive:

```text
red warning

bad food

cheat meal

failed diet
```

language.

Prefer:

```text
Here's how today looks.

Here's what still fits your plan.

Here are some good options.
```

---

# 66. Nutrition Navigation UX

Suggested mobile flow:

```text
Nutrition Home

[ Scan ]

Today's progress

Meals

Recommended next meal

Meal Plan
```

Prioritize:

```text
Scan
```

and:

```text
What should I eat?
```

above advanced nutrition charts.

---

# 67. Empty State

New user:

```text
Nothing logged yet.

Take a photo of your meal
and AIVO will help estimate it.

[ Scan my first meal ]

or

[ Add manually ]
```

Do not display an empty analytics dashboard full of zeros.

---

# 68. Loading State

Scanning:

```text
Looking at your meal...

Identifying foods...

Estimating portions...

Checking nutrition...
```

Do not show fake percentage progress.

If inference takes longer:

```text
You can leave this screen.
We'll keep working on it.
```

only if asynchronous processing actually supports this behavior.

---

# 69. Scan Failure

Example:

```text
We couldn't confidently identify this meal.

Try another photo or add the foods manually.

[ Try another photo ]

[ Add manually ]
```

Do not generate low-confidence nutrition simply to avoid failure.

---

# 70. Recommendation Empty State

If no candidate satisfies all hard constraints:

```text
I couldn't find a strong match for all
of these filters.

Try:

• increasing the budget
• allowing more preparation time
• changing meal type
```

Do not silently violate:

```text
allergy
dietary restrictions
```

to produce a result.

---

# 71. Meal Plan Failure

If no weekly plan satisfies all constraints:

```text
Some preferences conflict.

The hardest constraint is:

Budget ≤ 500,000 VND/week

with:

3 meals/day
high-protein target
≤ 10-minute preparation
```

Where possible, identify the constraint causing infeasibility.

Let the user decide which soft constraint to relax.

---

# 72. Accessibility

Nutrition screens must support:

```text
screen reader

keyboard on Web

visible focus

large touch targets

clear selected state

text alternatives

sufficient contrast
```

Food nutrition information should not depend only on chart colors.

Example:

```text
Protein
92 / 120g
```

must remain readable without the progress bar.

---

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
