> [AIVO — Analysis & Insights Feature Design](README.md) · Part 7 of 11 · [← Previous](06-api-design.md) · [Next →](08-phase-2.md)

# 67. Insights vs Recommendations

These must remain separate.

## Analysis Insight

Describes evidence:

```text
Protein target reached:

3 of 7 tracked days.
```

## AI Recommendation

Suggests action:

```text
Add a protein-rich breakfast tomorrow
to improve protein consistency.
```

Architecture:

```text
Analysis
   ↓
Evidence
   ↓
Insight
   ↓
AI Coach
   ↓
Recommendation
```

---

# 68. AI Recommendation Flow

```text
ANALYSIS ENGINE

Weight trend
Nutrition state
Workout state
Movement quality
Muscle load
Recovery
        ↓
DETERMINISTIC RULE ENGINE
        ↓
Eligible actions
        ↓
AI COACH
        ↓
Personalized recommendation
```

Example:

```text
Analysis:

Lower-body load:
High

Remaining protein:
42 g

Remaining calories:
620 kcal

Workout consistency:
Strong
```

Rules:

```text
Do not recommend heavy lower-body training.
```

AI:

```text
Recommend:

30-minute upper-body workout

+

High-protein dinner under
620 kcal
```

---

# 69. Data Confidence

Advanced calculated state should expose confidence.

```ts
type MetricConfidence = "low" | "medium" | "high";
```

Confidence may depend on:

```text
Sample count

Data completeness

Sensor confidence

Measurement recency

Required source availability
```

Example:

```text
Recovery

State:
Moderate

Confidence:
Low

Missing:

Sleep data

Soreness input
```

---

# 70. Caching

Cache expensive analytics.

Example key:

```text
analysis:{userId}:{domain}:{period}:{version}
```

Example:

```text
analysis:user_123:overview:30d:v1
```

Invalidate when relevant domain data changes.

Never create a shared cache entry that can leak user analytics.

---

# 71. Long Range Aggregation

Avoid sending thousands of raw chart points.

Recommended resolution:

```text
7D
Daily

30D
Daily

3M
Daily / Weekly

6M
Weekly

1Y
Weekly

ALL
Weekly / Monthly
```

Aggregation should adapt to data density.

---

# 72. Privacy

Analysis handles potentially sensitive user information.

Requirements:

```text
Authenticate every API request

Identify user from server auth context

Never trust client userId

Keep analytics isolated by user

Avoid logging sensitive health data

Respect source-data deletion

Respect account deletion

Invalidate derived data after deletion

Minimize information sent to AI
```

---

# 73. Error Handling

Handle:

```text
No data

Partial data

Invalid measurement

Aggregation failure

Deleted source data

Timezone boundary errors

Division by zero

Unsupported metric

Trend calculation failure
```

Example:

```text
Not enough data yet

Log your weight for a few more days
to see a meaningful trend.
```

Never generate fake chart points.

---

# 74. Testing

Required tests:

```text
Metric formula tests

Timezone aggregation tests

Period comparison tests

Moving-average tests

Missing-data tests

Zero-value tests

Goal-progress tests

Percentage-change tests

Nutrition-adherence tests

Workout-completion tests

Workout-load tests

Movement-quality tests

Valid-rep-rate tests

Muscle-load tests

Recovery-state tests

Insight-rule tests

Authorization tests

Cache isolation tests

Historical recalculation tests
```

---

# 75. Formula Tests

Example:

```ts
describe("weight goal progress", () => {
  it("calculates weight-loss progress", () => {
    const progress = calculateWeightGoalProgress({
      start: 80,
      current: 76,
      target: 72,
    });

    expect(progress).toBe(50);
  });
});
```

Example:

```ts
describe("valid rep rate", () => {
  it("calculates valid rep percentage", () => {
    const result = calculateValidRepRate({
      detected: 40,
      valid: 36,
    });

    expect(result).toBe(90);
  });
});
```

Every important formula should have deterministic tests.

---

# 76. MVP

Implement first:

```text
Analysis Overview

Weight trend

7-day weight average

Weight goal progress

BMI

Calories/day

Protein/day

Calorie adherence

Protein adherence

Workout frequency

Workout duration

Workout completion

Session training load

Valid rep rate

Movement quality

Form issue analysis

Muscle-group load

Basic recovery state

Trend Engine

Period Comparison

Deterministic Insight Engine

Chart components

AI Coach context integration
```

---

# 77. Not MVP

Do NOT initially implement:

```text
Medical risk scoring

Medical diagnosis

Injury prediction

Advanced body-fat prediction

Large-scale ML forecasting

Complex predictive models

Complex causal analysis

Huge data warehouse

Dozens of chart types
```

Keep MVP:

```text
Simple

Deterministic

Explainable

Testable
```

---

[AIVO — Analysis & Insights Feature Design](README.md) · Part 7 of 11 · [← Previous](06-api-design.md) · [Next →](08-phase-2.md)
