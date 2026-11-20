> [AIVO — Analysis & Insights Feature Design](README.md) · Part 6 of 11 · [← Previous](05-data-completeness.md) · [Next →](07-insights-vs-recommendations.md)

# 58. API Design

Base:

```text
/api/analysis
```

Endpoints:

```http
GET /api/analysis/overview
```

```http
GET /api/analysis/body
```

```http
GET /api/analysis/nutrition
```

```http
GET /api/analysis/workouts
```

```http
GET /api/analysis/movement
```

```http
GET /api/analysis/recovery
```

```http
GET /api/analysis/insights
```

Period:

```text
?period=30d
```

Explicit range:

```text
?from=YYYY-MM-DD&to=YYYY-MM-DD
```

---

# 59. Overview API Response

Example:

```json
{
  "period": "30d",

  "body": {
    "currentWeightKg": 76.8,
    "weightChangeKg": -1.6,
    "trend": "down"
  },

  "goal": {
    "type": "weight_loss",
    "progressPercent": 68
  },

  "nutrition": {
    "averageCalories": 1850,
    "targetCalories": 1900,
    "averageProteinGrams": 121,
    "targetProteinGrams": 130,
    "calorieAdherence": 0.84,
    "proteinAdherence": 0.71
  },

  "workout": {
    "completedSessions": 4,
    "durationMinutes": 182,
    "completionRate": 0.89
  },

  "movement": {
    "quality": 89,
    "validRepRate": 0.91,
    "trend": "improving"
  },

  "recovery": {
    "state": "moderate_recovery_needed",
    "confidence": "medium"
  },

  "insights": []
}
```

---

# 60. Metric Registry

Define metrics centrally.

```ts
type MetricDefinition = {
  id: string;

  domain: string;

  unit: string;

  aggregation: "sum" | "average" | "latest" | "min" | "max" | "ratio";

  precision?: number;
};
```

Examples:

```text
body.weight

body.bmi

nutrition.calories

nutrition.protein

nutrition.calorie_adherence

nutrition.protein_adherence

workout.duration

workout.session_load

movement.valid_rep_rate

movement.quality

activity.steps
```

Metric definitions must NOT be scattered inside React components.

---

# 61. Backend Structure

Recommended:

```text
apps/api/src/features/analysis/
│
├── analysis.routes.ts
├── analysis.service.ts
├── analysis.types.ts
├── analysis.schemas.ts
│
├── metrics/
│   ├── metric.registry.ts
│   ├── body.metrics.ts
│   ├── nutrition.metrics.ts
│   ├── workout.metrics.ts
│   ├── movement.metrics.ts
│   └── recovery.metrics.ts
│
├── trends/
│   ├── trend.engine.ts
│   ├── moving-average.ts
│   └── period-comparison.ts
│
├── insights/
│   ├── insight.engine.ts
│   ├── body.insights.ts
│   ├── nutrition.insights.ts
│   ├── workout.insights.ts
│   ├── movement.insights.ts
│   └── recovery.insights.ts
│
└── repositories/
    └── analysis.repository.ts
```

Adapt this structure to the existing AIVO monorepo.

---

# 62. Data Ownership

Analysis is NOT the source of truth.

Correct:

```text
Profile
owns body/profile records

Nutrition
owns meals/macros

Workout
owns sessions/exercises

Coach Tracking
owns MediaPipe-derived session data

Analysis
reads normalized data
and calculates analytics
```

Incorrect:

```text
Analysis duplicates meal storage.

Analysis duplicates workout sessions.

Analysis stores another copy of the user's
primary weight history.
```

---

# 63. Daily Metrics Projection

Expensive analytics should support precomputed summaries.

Suggested table:

```text
user_daily_metrics
```

Conceptual fields:

```text
userId

date

weightKg

bmi

caloriesConsumed

proteinGrams

carbsGrams

fatGrams

steps

workoutCount

workoutDurationMinutes

sessionLoad

movementQuality

validRepRate

updatedAt
```

This is derived data.

It is NOT the primary source of truth.

---

# 64. Domain Event Flow

When data changes:

```text
Domain Event
      ↓
Analysis Projection
      ↓
Recalculate Day
      ↓
Invalidate Analytics Cache
      ↓
Relevant Trends Updated
```

Example events:

```text
weight.logged

weight.updated

weight.deleted

meal.logged

meal.updated

meal.deleted

workout.completed

workout.updated

workout.deleted

steps.synced

sleep.synced
```

---

# 65. Historical Recalculation

Derived analytics must support recalculation.

Example:

```text
User edits yesterday's meal
        ↓
Nutrition updates meal
        ↓
meal.updated
        ↓
Analysis recalculates yesterday
        ↓
Daily summary changes
        ↓
30-day nutrition analysis changes
        ↓
Cache invalidated
```

Never make derived metrics permanently immutable.

---

# 66. AI Coach Integration

Analysis supplies structured metrics.

Example:

```json
{
  "period": "30d",

  "weight": {
    "currentKg": 76.8,
    "changeKg": -1.6,
    "trend": "down"
  },

  "nutrition": {
    "calorieAdherence": 0.84,
    "proteinAdherence": 0.71
  },

  "workout": {
    "completionRate": 0.89,
    "weeklyAverageSessions": 3.8
  },

  "movement": {
    "quality": 89,
    "trend": "improving",
    "frequentIssue": "squat_insufficient_depth"
  },

  "recovery": {
    "state": "moderate_recovery_needed",
    "highLoadMuscles": ["quadriceps", "glutes"]
  }
}
```

AI Coach can then say:

```text
Your weight is moving toward your goal
and workout consistency is strong.

Your biggest opportunity right now is
protein consistency.

Your lower body also has elevated recent
training load, so an upper-body session
or recovery session is preferable today.
```

The AI did NOT calculate:

```text
-1.6 kg

84%

71%

89%

movement quality

muscle load
```

Analysis calculated those values.

---

[AIVO — Analysis & Insights Feature Design](README.md) · Part 6 of 11 · [← Previous](05-data-completeness.md) · [Next →](07-insights-vs-recommendations.md)
