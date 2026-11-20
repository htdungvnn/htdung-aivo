> [AIVO Nutrition Feature](README.md) · Part 3 of 8 · [← Previous](02-ai-model-strategy.md) · [Next →](04-price-data.md)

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

[AIVO Nutrition Feature](README.md) · Part 3 of 8 · [← Previous](02-ai-model-strategy.md) · [Next →](04-price-data.md)
