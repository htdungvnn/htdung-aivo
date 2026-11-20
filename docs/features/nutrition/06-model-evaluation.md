> [AIVO Nutrition Feature](README.md) · Part 6 of 8 · [← Previous](05-adaptive-planning.md) · [Next →](07-analytics.md)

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

[AIVO Nutrition Feature](README.md) · Part 6 of 8 · [← Previous](05-adaptive-planning.md) · [Next →](07-analytics.md)
