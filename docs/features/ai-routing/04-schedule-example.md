> [AIVO AI Model Routing & Cost Optimization Feature](README.md) · Part 4 of 6 · [← Previous](03-coach-complex-reasoning.md) · [Next →](05-ai-gateway.md)

# 32. Schedule Example

Request:

```json
{
  "feature": "SCHEDULE",
  "task": "WEEKLY_PLAN",
  "complexity": "MEDIUM",
  "capabilities": ["TEXT", "JSON", "REASONING"],
  "latency": "NORMAL",
  "quality": "NORMAL"
}
```

Router:

```text
Candidate Models
      ↓
Capability Filter
      ↓
Quality Filter
      ↓
Cost Comparison
      ↓
BALANCED_TEXT
```

---

# 33. AI Coach Example

Simple message:

```text
"What should I eat tonight?"
```

Router:

```text
COACH
+
NUTRITION_QUERY
+
LOW_COMPLEXITY
      ↓
CHEAP_TEXT
```

Complex message:

```text
"I'm trying to lose weight but I'm constantly tired,
missing workouts and sleeping poorly.
Should I change my plan?"
```

Router:

```text
COACH
+
MULTI_DOMAIN_REASONING
+
HIGH_COMPLEXITY
      ↓
STRONG_REASONING
```

---

# 34. Escalation

Default strategy:

```text
CHEAPEST MODEL
      ↓
Execute
      ↓
Validate
      │
      ├── Valid
      │     ↓
      │   Return
      │
      └── Invalid
            ↓
        Next Model
            ↓
         Execute
```

Example:

```text
CHEAP_TEXT
      ↓
Invalid JSON
      ↓
Retry Format Once
      ↓
Still Invalid
      ↓
BALANCED_TEXT
```

Do NOT immediately escalate because the response wording is imperfect.

---

# 35. Fallback Strategy

Model failure:

```text
Primary Model
      ↓
Timeout / Error
      ↓
Fallback Model
```

Example:

```text
CHEAP_TEXT_PRIMARY

↓

CHEAP_TEXT_FALLBACK

↓

BALANCED_TEXT
```

Fallback rules should consider:

```text
Availability

Latency

Cost

Capability

Error Type
```

---

# 36. Quality Validation

Every structured AI task SHOULD have validation.

Example:

```text
AI Output
      ↓
JSON Schema Validation
      ↓
Business Rule Validation
      ↓
Domain Validation
```

Nutrition:

```text
Food exists?

Quantity valid?

Calories reasonable?
```

Schedule:

```text
Time valid?

Conflict?

Availability?

Recovery?
```

Workout:

```text
Exercise exists?

Equipment available?

Duration valid?

Injury restriction?
```

---

# 37. Cost Estimation

Before execution:

```text
Estimated Input Tokens
+
Expected Output Tokens
+
Model Price
      ↓
Estimated Cost
```

Conceptually:

```text
cost =

(inputTokens / 1,000,000 × inputPrice)

+

(outputTokens / 1,000,000 × outputPrice)
```

Router selects:

```text
minimum(
  models meeting capability + quality requirements
)
```

---

# 38. Cost Budget Per Feature

AIVO can define relative budgets:

```text
Intent Classification
VERY_LOW

Structured Extraction
VERY_LOW

Nutrition Recognition
LOW

Meal Recommendation
LOW

Schedule Planning
MEDIUM

Weekly Planning
MEDIUM

AI Coach Simple
LOW

AI Coach Complex
HIGH

Weekly Report
LOW
```

This prevents accidental expensive inference.

---

# 39. User-Level AI Budget

Optional:

```text
User AI Budget
```

Example:

```text
FREE

STANDARD

PRO
```

FREE:

```text
Prefer cheapest models

Limit complex reasoning

Use deterministic systems aggressively
```

PRO:

```text
Allow stronger AI

More Coach reasoning

More automatic replanning

Advanced insights
```

Do NOT intentionally produce unsafe or incorrect output for lower tiers.

Feature differences should involve:

```text
Frequency

Depth

Automation

Model capability
```

not safety.

---

# 40. Prompt Optimization

Cost depends heavily on tokens.

Avoid:

```text
Send entire user history
```

Prefer:

```text
Raw History
      ↓
Backend Aggregation
      ↓
Relevant Context Selection
      ↓
Compact JSON
      ↓
AI
```

Bad:

```text
30 days of raw workout events
+
30 days of meals
+
all previous conversations
```

Good:

```json
{
  "goal": "LOSE_WEIGHT",
  "workoutCompletion7d": 0.75,
  "averageSleep7d": 6.4,
  "nutritionAdherence7d": 0.86,
  "recovery": "LOW"
}
```

---

# 41. Cache Strategy

AI results SHOULD be cached when safe.

Good cache candidates:

```text
Exercise descriptions

Food descriptions

Static recommendations

Weekly planning explanation

Common Coach responses

Reference content
```

Do NOT cache personalized dynamic answers globally.

Cache key example:

```text
feature
+
task
+
model
+
inputHash
+
promptVersion
```

---

[AIVO AI Model Routing & Cost Optimization Feature](README.md) · Part 4 of 6 · [← Previous](03-coach-complex-reasoning.md) · [Next →](05-ai-gateway.md)
