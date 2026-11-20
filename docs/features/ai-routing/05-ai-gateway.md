> [AIVO AI Model Routing & Cost Optimization Feature](README.md) · Part 5 of 6 · [← Previous](04-schedule-example.md) · [Next →](06-model-pricing-refresh.md)

# 42. AI Gateway

Recommended:

```text
AIVO
      ↓
Cloudflare AI Gateway
      ↓
Workers AI
```

Gateway responsibilities:

```text
Logging

Observability

Caching

Rate limiting

Usage tracking

Provider routing

Error monitoring
```

Centralizing calls also makes future provider changes easier.

---

# 43. Model Configuration

Model configuration SHOULD live outside feature implementation.

Example:

```text
ai-models.config.ts
```

Conceptual configuration:

```ts
export const aiModels = {
  cheapText: {
    primary: "@cf/meta/llama-3.2-1b-instruct",

    fallback: "@cf/meta/llama-3.2-3b-instruct",
  },

  balancedText: {
    primary: "@cf/meta/llama-3.2-3b-instruct",
  },

  vision: {
    primary: "@cf/meta/llama-3.2-11b-vision-instruct",
  },
};
```

Changing a model should NOT require changes to:

```text
Nutrition

Workout

Schedule

Coach
```

---

# 44. Feature Policy Configuration

Example:

```ts
const AI_FEATURE_POLICY = {
  NUTRITION_TEXT: {
    tier: "CHEAP_TEXT",
    maxRetries: 1,
  },

  NUTRITION_IMAGE: {
    tier: "VISION",
    maxRetries: 1,
  },

  WEEKLY_SCHEDULE: {
    tier: "BALANCED_TEXT",
    maxRetries: 1,
  },

  COACH_SIMPLE: {
    tier: "CHEAP_TEXT",
    maxRetries: 1,
  },

  COACH_COMPLEX: {
    tier: "STRONG_REASONING",
    maxRetries: 1,
  },
};
```

---

# 45. Observability

Track every AI request.

```text
requestId

userId

feature

task

model

modelTier

inputTokens

outputTokens

estimatedCost

actualCost

latency

success

fallbackUsed

validationResult

promptVersion

createdAt
```

---

# 46. AI Cost Dashboard

Admin dashboard:

```text
AI USAGE

Today
$0.84

This Month
$19.42

Requests
12,840

Average Cost
$0.0015

Cache Hit
34%

Fallback Rate
2.1%
```

By feature:

```text
Nutrition
$6.20

AI Coach
$5.90

Schedule
$3.40

Workout
$2.10

Reports
$1.82
```

By model:

```text
CHEAP_TEXT
74%

BALANCED_TEXT
18%

VISION
6%

STRONG_REASONING
2%
```

---

# 47. Cost Alerts

Create alerts:

```text
Daily AI budget exceeded

Model cost increased

Feature cost spike

Unexpected fallback rate

Strong model usage spike

Average tokens increased
```

Example:

```text
ALERT

AI Coach STRONG_REASONING usage increased 240%

Expected
2%

Current
6.8%
```

---

# 48. Model Benchmarking

Do NOT choose models using price alone.

Maintain AIVO-specific benchmark datasets.

Example:

```text
Nutrition Extraction
100 samples

Schedule Planning
100 samples

Coach Intent
200 samples

Workout Generation
100 samples

Meal Recognition
100 images
```

For each model measure:

```text
Accuracy

JSON Validity

Constraint Compliance

Latency

Cost

Fallback Rate
```

Calculate:

```text
Cost / Successful Request
```

This metric is more useful than raw token price.

---

# 49. Model Selection Rule

Example:

```text
Model A

Cost
$0.0001

Success
70%
```

vs:

```text
Model B

Cost
$0.0002

Success
98%
```

Model A may not actually be cheaper because failures cause retries.

Optimize:

```text
Effective Cost

=

Total AI Cost
─────────────
Successful Requests
```

---

# 50. Automatic Model Evaluation

Future system:

```text
Model Registry
      ↓
Benchmark Runner
      ↓
Quality Score
      ↓
Cost Score
      ↓
Latency Score
      ↓
Routing Score
```

Example:

```text
routingScore =

qualityWeight × quality

-

costWeight × normalizedCost

-

latencyWeight × normalizedLatency
```

Only models exceeding minimum quality are candidates.

---

# 51. Dynamic Model Replacement

Models change quickly.

Therefore:

```text
Feature
→ Logical Tier
```

Never:

```text
Feature
→ Permanent Model ID
```

Example:

```text
Nutrition Extraction
      ↓
CHEAP_TEXT
```

Today:

```text
CHEAP_TEXT
→ Llama 3.2 1B
```

Future:

```text
CHEAP_TEXT
→ New cheaper model
```

No feature code changes required.

---

[AIVO AI Model Routing & Cost Optimization Feature](README.md) · Part 5 of 6 · [← Previous](04-schedule-example.md) · [Next →](06-model-pricing-refresh.md)
