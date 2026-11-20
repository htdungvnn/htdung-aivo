> [AIVO Nutrition Feature](README.md) · Part 4 of 8 · [← Previous](03-daily-nutrition.md) · [Next →](05-adaptive-planning.md)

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

[AIVO Nutrition Feature](README.md) · Part 4 of 8 · [← Previous](03-daily-nutrition.md) · [Next →](05-adaptive-planning.md)
