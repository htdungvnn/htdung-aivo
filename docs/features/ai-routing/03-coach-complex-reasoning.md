> [AIVO AI Model Routing & Cost Optimization Feature](README.md) · Part 3 of 6 · [← Previous](02-nutrition-image-analysis.md) · [Next →](04-schedule-example.md)

# 21. Coach Complex Reasoning

Examples:

```text
I have been tired recently and keep missing workouts.
Should I change my weekly plan?
```

This requires:

```text
Workout History

Sleep

Schedule

Goals

Nutrition

Recent Behavior
```

Route:

```text
STRONG_REASONING
```

Only complex Coach messages should reach this tier.

---

# 22. Analytics

Most analytics SHOULD NOT use generative AI.

Use code/database for:

```text
Average calories

Weight trend

Workout completion

Sleep average

Daily streak

Weekly comparison

Chart data

Goal progress
```

Cost:

```text
$0 AI cost
```

AI is optional for:

```text
Explain trend

Generate insight

Summarize progress
```

Use:

```text
CHEAP_TEXT
```

---

# 23. Weekly Reports

Pipeline:

```text
Database
      ↓
Analytics Engine
      ↓
Structured Weekly Metrics
      ↓
CHEAP_TEXT
      ↓
Human-Friendly Summary
```

Example input:

```json
{
  "weightChange": -0.4,
  "workouts": {
    "planned": 4,
    "completed": 3
  },
  "nutritionAdherence": 0.87,
  "averageSleep": 7.1
}
```

AI only generates the narrative.

---

# 24. Daily Missions

AI SHOULD NOT be required every day.

Mission templates:

```text
Hydration

Workout

Nutrition

Walking

Sleep

Recovery
```

Rule engine creates tasks.

Example:

```text
Weight Loss Goal
+
Workout Day
+
2300 kcal target
      ↓
Mission Engine
```

Produces:

```text
Complete workout

Stay within calorie target

Reach hydration target

Reach step target
```

AI cost:

```text
$0
```

Use AI only for special personalized missions.

---

# 25. Embeddings

For semantic search or memory:

```text
User Notes

Coach Memory

Nutrition Knowledge

Workout Knowledge
```

Use an embedding-specific model.

Do NOT use generative LLMs for embeddings.

Possible Cloudflare family:

```text
BGE
```

Routing type:

```text
EMBEDDING
```

Choose the smallest embedding model that meets retrieval quality requirements.

---

# 26. Safety Classification

Safety can use:

```text
Safety Model
```

or deterministic safety filters depending on the situation.

Do NOT send every request through the strongest general-purpose model only for moderation.

---

# 27. Recommended Model Tiers

Do NOT tightly couple AIVO features to specific model IDs.

Create logical tiers.

```text
TIER_0
NO_AI

TIER_1
CHEAP_TEXT

TIER_2
BALANCED_TEXT

TIER_3
STRONG_REASONING

VISION

EMBEDDING

SAFETY
```

---

# 28. Example Tier Configuration

```ts
const MODEL_TIERS = {
  CHEAP_TEXT: [
    "@cf/meta/llama-3.2-1b-instruct",
    "@cf/meta/llama-3.2-3b-instruct",
  ],

  BALANCED_TEXT: ["@cf/meta/llama-3.2-3b-instruct"],

  VISION: ["@cf/meta/llama-3.2-11b-vision-instruct"],
};
```

The actual list SHOULD be configurable.

---

# 29. Feature Model Mapping

```text
Authentication
→ NO_AI

Onboarding Extraction
→ CHEAP_TEXT

Nutrition Text Recognition
→ CHEAP_TEXT

Nutrition Image Recognition
→ VISION

Nutrition Calculation
→ NO_AI

Meal Recommendation
→ CHEAP_TEXT

Weekly Meal Planning
→ BALANCED_TEXT

Workout Generation
→ CHEAP_TEXT / BALANCED_TEXT

Realtime Workout Detection
→ NO_AI / ON_DEVICE

Realtime Workout Correction
→ NO_AI / RULE_ENGINE

Schedule Simple Reschedule
→ NO_AI

Schedule Conflict Detection
→ NO_AI

Weekly AI Schedule
→ BALANCED_TEXT

Daily Schedule Adjustment
→ NO_AI first
→ CHEAP_TEXT if needed

Coach Intent Detection
→ CHEAP_TEXT

Coach Simple Question
→ CHEAP_TEXT

Coach Complex Reasoning
→ STRONG_REASONING

Analytics Calculation
→ NO_AI

Analytics Explanation
→ CHEAP_TEXT

Weekly Report
→ CHEAP_TEXT

Mission Generation
→ NO_AI

Personalized Mission
→ CHEAP_TEXT

Semantic Search
→ EMBEDDING

Safety Classification
→ SAFETY
```

---

# 30. Routing Request

All AI requests should use a common structure.

```ts
type AIRequest = {
  feature:
    | "ONBOARDING"
    | "NUTRITION"
    | "WORKOUT"
    | "SCHEDULE"
    | "COACH"
    | "ANALYTICS"
    | "MISSION"
    | "REPORT";

  task: string;

  complexity: "LOW" | "MEDIUM" | "HIGH";

  capabilities: ("TEXT" | "VISION" | "JSON" | "REASONING" | "EMBEDDING")[];

  latency: "REALTIME" | "NORMAL" | "BACKGROUND";

  quality: "LOW" | "NORMAL" | "HIGH";

  maxCost?: number;
};
```

---

# 31. Routing Example

Nutrition image:

```json
{
  "feature": "NUTRITION",
  "task": "FOOD_IMAGE_RECOGNITION",
  "complexity": "MEDIUM",
  "capabilities": ["VISION", "JSON"],
  "latency": "NORMAL",
  "quality": "NORMAL"
}
```

Router:

```text
Requires Vision
      ↓
Filter Vision Models
      ↓
Rank by Cost
      ↓
Select Cheapest Qualified Model
```

---

[AIVO AI Model Routing & Cost Optimization Feature](README.md) · Part 3 of 6 · [← Previous](02-nutrition-image-analysis.md) · [Next →](04-schedule-example.md)
