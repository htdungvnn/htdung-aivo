> [AIVO — Analysis & Insights Feature Design](README.md) · Part 5 of 11 · [← Previous](04-muscle-group-load.md) · [Next →](06-api-design.md)

# 47. Data Completeness

Formula:

```text
Data Completeness =

Observed Valid Days
/
Expected Days

× 100
```

Example:

```text
Period:
30 days

Weight measurements:
12 days

Completeness:
40%
```

UI should preferably say:

```text
12 measurements during the last 30 days
```

instead of implying the missing days had zero values.

---

# 48. Insight Engine

The Insight Engine consumes calculated metrics.

It does NOT calculate raw metrics itself.

```text
Metrics
   ↓
Trends
   ↓
States
   ↓
Insight Rules
   ↓
Insight
```

Possible insights:

```text
Weight trend is decreasing.

Workout consistency improved.

Protein target is frequently missed.

Squat movement quality is improving.

Lower-body training load is high.

Recovery data is currently incomplete.
```

---

# 49. Insight Data Model

```ts
type AnalysisInsight = {
  id: string;

  category:
    | "body"
    | "nutrition"
    | "workout"
    | "movement"
    | "recovery"
    | "activity"
    | "goal";

  type: "positive" | "neutral" | "attention";

  title: string;

  message: string;

  evidence: InsightEvidence[];

  priority: number;

  createdAt: string;
};
```

Evidence:

```ts
type InsightEvidence = {
  metric: string;

  current?: number;

  previous?: number;

  target?: number;

  unit?: string;
};
```

---

# 50. Insight Example

```json
{
  "id": "protein-adherence-low",
  "category": "nutrition",
  "type": "attention",
  "title": "Protein consistency is below target",
  "message": "You reached your protein target on 3 of 7 tracked days.",
  "evidence": [
    {
      "metric": "nutrition.protein_adherence",
      "current": 42.86,
      "target": 80,
      "unit": "percent"
    }
  ],
  "priority": 80
}
```

Every insight must retain evidence.

---

# 51. Insight Priority

Suggested ordering:

```text
1. Safety-related state

2. Goal progress

3. Recovery

4. Nutrition gaps

5. Training consistency

6. Movement quality

7. Activity/habits
```

Overview should normally show:

```text
3–5 insights
```

not dozens.

---

# 52. Chart Types

Keep chart types limited and predictable.

## Line Chart

Use for:

```text
Weight

BMI

Exercise progress

Movement quality

Long-term recovery state
```

## Bar Chart

Use for:

```text
Calories

Steps

Workout frequency

Training load

Form issues
```

## Stacked Bar

Use for:

```text
Macros

Workout categories
```

## Progress Bar

Use for:

```text
Goal progress

Protein target

Calorie target

Workout completion
```

## Donut

Use only for composition at a single point in time.

Avoid donut charts for trends.

---

# 53. Chart Data Contract

UI chart components must not calculate analytics.

They consume normalized data.

```ts
type ChartPoint = {
  timestamp: string;

  value: number | null;
};
```

Series:

```ts
type ChartSeries = {
  id: string;

  label: string;

  unit: string;

  points: ChartPoint[];
};
```

Example:

```json
{
  "id": "body.weight",
  "label": "Weight",
  "unit": "kg",
  "points": [
    {
      "timestamp": "2026-11-01",
      "value": 78.4
    },
    {
      "timestamp": "2026-11-08",
      "value": 77.8
    },
    {
      "timestamp": "2026-11-14",
      "value": 76.8
    }
  ]
}
```

---

# 54. Chart UX Rules

Every chart should have:

```text
Title

Current value

Unit

Selected period

Tooltip

Accessible label

Loading state

Empty state

Error state
```

When applicable:

```text
Target

Moving average

Trend

Previous-period comparison
```

---

# 55. Chart Empty State

Example:

```text
No weight trend yet

Log at least two weight measurements
to start seeing your progress.

[ Log Weight ]
```

Never display an unexplained empty chart.

---

# 56. Analysis Navigation

Recommended mobile navigation:

```text
Analysis

├── Overview
├── Body
├── Nutrition
├── Workout
├── Movement
└── Recovery
```

Period selector:

```text
[ 7D ] [ 30D ] [ 3M ] [ 6M ] [ 1Y ]
```

---

# 57. Overview UI

```text
┌───────────────────────────────┐
│ ANALYSIS                      │
│                               │
│ [7D] [30D] [3M] [6M] [1Y]    │
├───────────────────────────────┤
│ PROGRESS                      │
│                               │
│ 76.8 kg                       │
│ ↓ 1.6 kg                      │
│                               │
│       WEIGHT CHART            │
│                               │
├───────────────────────────────┤
│ GOAL                          │
│                               │
│ ████████████░░░░ 68%          │
│                               │
├───────────────────────────────┤
│ NUTRITION                     │
│                               │
│ Calories   1,850 / 1,900      │
│ Protein     121 / 130 g       │
│                               │
├───────────────────────────────┤
│ TRAINING                      │
│                               │
│ 4 workouts                    │
│ 182 min                       │
│ 89% completion                │
│                               │
├───────────────────────────────┤
│ MOVEMENT                      │
│                               │
│ Quality                  89   │
│ Valid Reps               91%  │
│ Trend              Improving  │
│                               │
├───────────────────────────────┤
│ RECOVERY                      │
│                               │
│ Lower Body        Moderate    │
│ Upper Body        Ready       │
│                               │
├───────────────────────────────┤
│ INSIGHTS                      │
│                               │
│ Protein consistency is the    │
│ biggest opportunity this      │
│ week.                         │
│                               │
│ [ Ask Coach ]                 │
└───────────────────────────────┘
```

---

[AIVO — Analysis & Insights Feature Design](README.md) · Part 5 of 11 · [← Previous](04-muscle-group-load.md) · [Next →](06-api-design.md)
