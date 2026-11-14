# AIVO — Analysis & Insights Feature Design

> Status: Implemented
> Feature: Analysis & Insights
> Platforms: Expo Mobile + Next.js Web
> Backend: Hono on Cloudflare Workers
> Storage: Cloudflare D1
> AI Integration: AIVO AI Coach
> Purpose: Calculate user data deterministically and transform it into charts, trends, insights, body state and AI Coach context.
> Implementation notes: [`docs/features/analysis-implementation.md`](./analysis-implementation.md)

---

# 1. Overview

The Analysis & Insights feature is the numerical intelligence layer of AIVO.

Its responsibility is to transform user data into understandable information such as:

- Body progress
- Weight trends
- BMI trends
- Goal progress
- Daily calorie balance
- Protein and macro adherence
- Workout frequency
- Workout duration
- Workout consistency
- Training volume
- Exercise performance
- Movement quality
- Form issue trends
- Muscle-group load
- Recovery/readiness estimates
- Step/activity trends
- Habit consistency

The feature should answer:

```text
What happened?

What is changing?

Am I progressing?

Where am I falling behind?

What is my current body/training state?

What should AIVO recommend next?
```

Analysis is NOT an LLM calculation engine.

Core calculations must be deterministic.

```text
User Data
   ↓
Normalization
   ↓
Deterministic Calculation Engine
   ↓
Metrics
   ↓
Trend Engine
   ↓
State Engine
   ↓
Insight Engine
   ↓
Charts + Information Cards
   ↓
Structured AI Coach Context
```

AI may explain calculated results and generate recommendations.

AI must NOT be the source of truth for calculated metrics.

---

# 2. Core Principle

AIVO analytics follows:

```text
RAW DATA
   ↓
NORMALIZE
   ↓
VALIDATE
   ↓
CALCULATE
   ↓
AGGREGATE
   ↓
COMPARE
   ↓
DETECT TREND
   ↓
CALCULATE STATE
   ↓
GENERATE INSIGHT
   ↓
VISUALIZE
   ↓
AI COACH
```

Never use an LLM to calculate values such as:

- BMI
- Weight change
- Calorie totals
- Macro totals
- Protein totals
- Adherence percentages
- Workout counts
- Training duration
- Rep counts
- Workout volume
- Average values
- Percentage changes
- Moving averages
- Goal completion percentage
- Session load
- Muscle-group load
- Movement quality
- Trend direction

These calculations belong in application code.

---

# 3. Architecture

```text
                    DATA SOURCES
                         │
      ┌──────────────────┼──────────────────┐
      │                  │                  │
      ▼                  ▼                  ▼
   PROFILE           NUTRITION          WORKOUT
      │                  │                  │
      ▼                  ▼                  ▼
 BODY DATA          MEAL DATA        SESSION DATA
                                            │
                                            ▼
                                     MEDIAPIPE DATA
      │                  │                  │
      └──────────────────┼──────────────────┘
                         │
                         ▼
                  NORMALIZATION
                         │
                         ▼
                CALCULATION ENGINE
                         │
          ┌──────────────┼──────────────┐
          │              │              │
          ▼              ▼              ▼
       METRICS         TRENDS         STATES
          │              │              │
          └──────────────┼──────────────┘
                         │
                         ▼
                  INSIGHT ENGINE
                         │
             ┌───────────┴───────────┐
             │                       │
             ▼                       ▼
         DASHBOARD               AI COACH
             │                       │
             ▼                       ▼
          CHARTS              RECOMMENDATIONS
```

---

# 4. Analysis Domains

The feature should expose the following analytics domains:

```text
Overview

Body

Nutrition

Workout

Movement

Recovery

Activity

Goals
```

Each domain owns its metrics.

---

# 5. Overview Dashboard

The main Analysis screen should summarize only the most useful information.

Example:

```text
PROGRESS

Weight
76.8 kg

↓ 1.6 kg in 30 days

Goal
72 kg

68% complete

────────────────────────

NUTRITION

Calories
1,850 avg / 1,900 target

Protein
121 g avg / 130 g target

Adherence
84%

────────────────────────

TRAINING

Workouts
4 this week

Training time
182 min

Completion
89%

────────────────────────

MOVEMENT

Quality
82 / 100

Valid reps
91%

Trend
Improving

────────────────────────

BODY STATE

Recovery
Moderate

Lower Body
High recent load

Upper Body
Ready
```

Do not show every metric on the Overview screen.

Detailed metrics belong in their corresponding domain.

---

# 6. Time Range

Charts should support:

```text
7D

30D

3M

6M

1Y

ALL
```

Example:

```ts
type AnalysisPeriod = "7d" | "30d" | "3m" | "6m" | "1y" | "all";
```

Daily aggregation must respect the user's local timezone.

---

# 7. Standard Metric Result

Use a common normalized metric type.

```ts
type MetricConfidence = "low" | "medium" | "high";

type MetricResult = {
  id: string;

  value: number | null;

  unit: string;

  sampleCount: number;

  dataCompleteness?: number;

  confidence?: MetricConfidence;

  calculatedAt: string;
};
```

Missing metrics must use:

```ts
value: null;
```

Do NOT use:

```ts
value: 0;
```

unless zero is actually known.

---

# 8. Body Analytics

Body analytics can calculate:

```text
Current weight

Starting weight

Target weight

Weight change

Weight percentage change

Weight trend

7-day moving average

BMI

Goal progress

Body measurements

Body-fat percentage if available
```

Do not invent body composition data.

---

# 9. Weight Change

Formula:

```text
Weight Change =
Current Weight - Starting Weight
```

Example:

```text
Starting:
78.4 kg

Current:
76.8 kg

Change:
-1.6 kg
```

Percentage:

```text
Weight Change % =

(Current Weight - Starting Weight)
/
Starting Weight

× 100
```

Example:

```text
(76.8 - 78.4) / 78.4 × 100

≈ -2.04%
```

---

# 10. Weight Trend Chart

Use:

```text
Line Chart
```

Series:

```text
Raw Weight

7-Day Moving Average

Target Weight
```

Example:

```text
80 ┤ ●
   │   ●
79 ┤     ●
   │        ●
78 ┤           ●
   │              ●
77 ┤                 ●
   │
76 ┼---------------- TARGET
   └────────────────────────
     W1  W2  W3  W4
```

Raw weight should be visually lighter than the trend line.

---

# 11. 7-Day Moving Average

Formula:

```text
MA7 =
Sum of available measurements
during the previous 7 days
/
Number of valid measurements
```

Do not fabricate missing measurements.

If multiple measurements exist on the same date, recommended MVP rule:

```text
Use latest valid measurement
for that local calendar day.
```

---

# 12. BMI

Formula:

```text
BMI =
weightKg / heightMeters²
```

Example:

```text
Weight:
76.8 kg

Height:
1.75 m

BMI:
76.8 / (1.75 × 1.75)

≈ 25.08
```

BMI is only one general body metric.

Do not use it to diagnose a medical condition.

---

# 13. Goal Progress

For weight loss:

```text
Progress =

(Start Weight - Current Weight)
/
(Start Weight - Target Weight)

× 100
```

Example:

```text
Start:
80 kg

Current:
76 kg

Target:
72 kg

Progress:
50%
```

UI:

```text
80 KG            76 KG             72 KG
START             NOW              TARGET

██████████░░░░░░░░░░

50%
```

Display progress may be clamped:

```text
0–100%
```

Keep real values internally.

---

# 14. Nutrition Analytics

Nutrition analytics includes:

```text
Daily calories

Average calories

Calorie target adherence

Protein

Protein target adherence

Carbohydrates

Fat

Macro distribution

Meal frequency

Logged-day consistency

Calorie target balance

Nutrition streak
```

---

# 15. Daily Calorie Balance

Formula:

```text
Calorie Target Balance =

Consumed Calories
-
Target Calories
```

Example:

```text
Consumed:
1,820 kcal

Target:
1,900 kcal

Balance:
-80 kcal
```

This represents difference from AIVO target.

It must NOT automatically be interpreted as physiological energy deficit because energy expenditure is a separate calculation.

---

# 16. Calories Chart

Use:

```text
Bar Chart
+
Target Line
```

Example:

```text
2200 ┤
2000 ┤          █
1900 ┼──────── TARGET ─────────
1800 ┤ █    █       █
1600 ┤      █              █
     └───────────────────────
       M T W T F S S
```

Each day should support:

```text
Within target range

Below target range

Above target range

Insufficient data
```

---

# 17. Calorie Adherence

Do not require exact target matching.

Example configurable range:

```text
Target ±5%
```

For:

```text
Target:
1,900 kcal
```

range:

```text
Minimum:
1,805 kcal

Maximum:
1,995 kcal
```

Formula:

```text
Adherence =

Days Within Target Range
/
Days With Sufficient Nutrition Data

× 100
```

Example:

```text
Tracked days:
7

Within target:
6

Adherence:
85.7%
```

---

# 18. Protein Analytics

Calculate:

```text
Daily protein

Average protein

Target protein

Protein target difference

Protein adherence
```

Example:

```text
PROTEIN

Average
121 g/day

Target
130 g/day

Difference
-9 g/day

Target reached
5 / 7 tracked days
```

---

# 19. Macro Distribution

Possible visualization:

```text
Stacked Bar
```

Example:

```text
Mon ███████PPPPCCCCCCCCFFFF

Tue █████PPPPPCCCCCCCCCCFFF

Wed ███████PPPCCCCCCCFFFFFF
```

where:

```text
P = Protein
C = Carbohydrate
F = Fat
```

A donut chart may be used for one selected day.

For time comparison prefer stacked bars.

---

# 20. Workout Analytics

Calculate:

```text
Sessions planned

Sessions completed

Workout completion rate

Total training duration

Average workout duration

Sets

Reps

Exercise frequency

Training streak

Training volume

Session load

Muscle-group load

Workout consistency
```

---

# 21. Workout Completion

Formula:

```text
Completion Rate =

Completed Planned Sessions
/
Planned Sessions

× 100
```

Example:

```text
Planned:
5

Completed:
4

Completion:
80%
```

Spontaneous workouts should be stored separately from scheduled-workout adherence calculations.

---

# 22. Workout Frequency

Recommended chart:

```text
Weekly Bar Chart
```

Example:

```text
5 ┤
4 ┤          █
3 ┤     █    █     █
2 ┤ █   █    █     █
1 ┤ █   █    █     █
  └────────────────────
   W1  W2   W3    W4
```

---

# 23. Workout Duration

Calculate:

```text
Total Training Minutes

Average Session Duration

Longest Valid Session

Shortest Valid Session
```

Example:

```text
THIS WEEK

Sessions
4

Training time
182 min

Average
45.5 min/session
```

---

# 24. Training Volume

If external resistance/load is known:

```text
Training Volume =

Sets × Reps × Load
```

Example:

```text
Squat

3 sets
10 reps
60 kg

Volume:

3 × 10 × 60

= 1,800 kg
```

Training volume should primarily be compared for the same exercise.

Do not assume volume values from unrelated exercises are biomechanically equivalent.

---

# 25. Exercise Progress

Example:

```text
SQUAT VOLUME

2200 ┤                  ●
2000 ┤             ●
1800 ┤        ●
1600 ┤   ●
     └──────────────────────
       W1  W2  W3  W4
```

Possible progress metrics:

```text
Load

Volume

Reps

Valid reps

Range of motion

Tempo

Movement quality
```

---

# 26. MediaPipe Analytics

The offline Workout Coach can provide derived movement data.

Examples:

```text
Detected reps

Valid reps

Invalid reps

Joint angle range

Range of motion

Rep duration

Eccentric duration

Concentric duration

Form issues

Pose confidence
```

Analysis consumes derived data.

It should NOT require camera video.

---

# 27. Valid Rep Rate

Formula:

```text
Valid Rep Rate =

Valid Reps
/
Detected Reps

× 100
```

Example:

```text
Detected:
36

Valid:
32

Valid Rate:
88.9%
```

Handle:

```text
Detected Reps = 0
```

as insufficient data.

Never divide by zero.

---

# 28. Movement Quality

Movement Quality can combine:

```text
Valid Rep Rate

Range-of-Motion Consistency

Tempo Consistency

Form Quality

Tracking Confidence
```

Conceptual formula:

```text
Movement Quality =

ValidRepScore × 0.40

+

ROMConsistency × 0.25

+

TempoConsistency × 0.20

+

FormQuality × 0.15
```

All values should be normalized.

Example:

```text
0–100
```

This is an AIVO coaching score.

It is NOT a clinical biomechanical score.

---

# 29. Movement Quality Chart

Use:

```text
Line Chart
```

Example:

```text
100 ┤
 90 ┤                    ●
 85 ┤              ●
 80 ┤        ●
 75 ┤    ●
 70 ┤
    └────────────────────────
      S1   S2   S3   S4
```

Supporting information:

```text
Movement Quality

Current:
89

Previous:
82

Change:
+7

Trend:
Improving
```

---

# 30. Form Issue Analytics

Aggregate MediaPipe rule events.

Example:

```text
SQUAT
LAST 30 DAYS

Insufficient depth
12

Knee alignment
7

Too fast
5

Incomplete lockout
3
```

Use:

```text
Horizontal Bar Chart
```

Example:

```text
Insufficient depth ████████████ 12

Knee alignment     ███████       7

Too fast           █████         5

Lockout            ███           3
```

---

# 31. Form Issue Trend

Display whether each issue is:

```text
Improving

Stable

Getting worse

Insufficient data
```

Example:

```text
Squat Depth Issue

Previous 4 sessions:
18 occurrences

Latest 4 sessions:
7 occurrences

Trend:
Improving
```

This comparison must be calculated deterministically.

---

# 32. Session Load

When RPE exists:

```text
Session Load =

Duration Minutes
×
Session RPE
```

Example:

```text
45 min
×
7 RPE

=

315 AU
```

`AU` means arbitrary units.

This is a training-management metric, not a physiological measurement.

---

# 33. Training Load Chart

Use:

```text
Bar Chart
+
Moving Average
```

Example:

```text
1000 ┤
 900 ┤               █
 800 ┤       █       █
 700 ┤ █     █       █
 600 ┤ █     █   █   █
     └──────────────────
       W1   W2  W3  W4
```

Support:

```text
Daily load

Weekly load
```

---

# 34. Muscle Group Load

Every exercise can provide muscle contribution weights.

Example:

```json
{
  "exerciseId": "squat",
  "muscles": {
    "quadriceps": 1.0,
    "glutes": 0.9,
    "hamstrings": 0.5,
    "core": 0.4
  }
}
```

Formula:

```text
Muscle Load =

Exercise Session Load
×
Muscle Contribution
```

This generates an estimated coaching metric.

---

# 35. Muscle Load UI

MVP should use horizontal load bars.

Example:

```text
MUSCLE LOAD

Quadriceps
█████████░ HIGH

Glutes
████████░░ HIGH

Hamstrings
█████░░░░░ MODERATE

Core
████░░░░░░ MODERATE

Chest
██░░░░░░░░ LOW
```

Later versions may include an anatomical body map.

---

# 36. Recovery Analytics

Recovery may consider:

```text
Recent training load

Muscle-group load

Time since last training

Nutrition adherence

Protein intake

Sleep when available

User-reported soreness

User-reported energy
```

The result is a coaching estimate.

It is NOT a medical assessment.

---

# 37. Recovery State

Use understandable states:

```ts
type RecoveryState =
  | "ready"
  | "mostly_ready"
  | "moderate_recovery_needed"
  | "recovery_recommended"
  | "insufficient_data";
```

Example:

```text
LOWER BODY

Moderate Recovery Needed

Reasons:

High quadriceps load yesterday

High glute load yesterday

Protein target missed
```

---

# 38. Muscle Recovery

Recovery can be calculated per muscle group.

Conceptual output:

```ts
type MuscleRecoveryState = {
  muscleGroup: string;

  state: RecoveryState;

  recentLoad: number;

  hoursSinceLastLoad: number;

  confidence: MetricConfidence;
};
```

Example:

```text
Quadriceps

Recent Load:
High

Last trained:
18h ago

Recovery:
Moderate Recovery Needed
```

---

# 39. Recovery Visualization

Prefer a state timeline.

```text
MON    READY

TUE    READY

WED    MODERATE

THU    RECOVERY

FRI    MOSTLY READY

SAT    READY
```

If a numeric internal score exists:

```text
Recovery Estimate:
68 / 100

Confidence:
Medium
```

Do not show fake precision without supporting data.

---

# 40. Activity Analytics

Possible metrics:

```text
Steps

Active minutes

Walking distance

Exercise minutes

Activity streak
```

Potential future providers:

```text
Apple Health

Health Connect

Wearables
```

Analysis should only consume normalized internal metrics.

---

# 41. Steps Chart

Use:

```text
Bar Chart
+
Target Line
```

Example:

```text
10000 ┼──────── TARGET ────────

 8000 ┤      █       █

 6000 ┤ █    █   █   █

 4000 ┤ █ █  █   █   █

      └────────────────────

       M T W T F S S
```

---

# 42. Trend Engine

Trend logic should be generic.

```ts
type TrendDirection = "up" | "down" | "stable" | "insufficient_data";
```

Result:

```ts
type TrendResult = {
  direction: TrendDirection;

  absoluteChange?: number;

  percentageChange?: number;

  currentAverage?: number;

  previousAverage?: number;

  sampleCount: number;

  confidence: MetricConfidence;
};
```

---

# 43. Period Comparison

Support:

```text
This week
vs
Last week
```

```text
Last 30 days
vs
Previous 30 days
```

```text
This month
vs
Previous month
```

Always compare equivalent periods.

---

# 44. Percentage Change

Formula:

```text
Percentage Change =

(Current - Previous)
/
|Previous|

× 100
```

Special handling is required when:

```text
Previous = 0
```

Example:

```text
Previous workouts:
0

Current:
3
```

Display:

```text
+3 workouts
```

Do NOT display:

```text
+Infinity%
```

---

# 45. Trend Stability

Tiny fluctuations should not automatically become trends.

Each metric should have:

```text
minimumMeaningfulChange
```

Conceptual config:

```ts
type TrendConfig = {
  metricId: string;

  minimumSamples: number;

  minimumAbsoluteChange?: number;

  minimumPercentageChange?: number;
};
```

Example:

```text
Weight:
Need sufficient measurements + meaningful change.

Calories:
Do not warn from tiny day-to-day variation.

Workout Sessions:
A difference of one session may be meaningful.
```

---

# 46. Missing Data

Missing data must remain missing.

Incorrect:

```text
No meals logged

Calories = 0
```

Correct:

```text
No meals logged

Nutrition data:
Insufficient
```

Metric response should support:

```text
value

sampleCount

dataCompleteness

confidence
```

---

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

# 78. Phase 2

Potential additions:

```text
Apple Health

Android Health Connect

Sleep trends

Heart rate

Resting heart rate

HRV

Wearable workout sync

Long-term strength progression

Personal records

Habit analytics

Weekly reports

Monthly reports

Anatomical muscle heatmap

Advanced recovery analytics
```

---

# 79. Correlation Is Not Causation

Example:

```text
Weight decreased during weeks
when workout frequency increased.
```

Analysis can report:

```text
Your workout frequency increased while
your weight trend moved downward.
```

It should NOT automatically claim:

```text
Your increased workout frequency caused
your weight loss.
```

Analysis must avoid unsupported causal conclusions.

---

# 80. Engineering Rules

Implementation MUST:

1. Use deterministic formulas.
2. Never use AI as the source of truth for numbers.
3. Read source data from the owning domain.
4. Never duplicate primary data ownership.
5. Keep missing data missing.
6. Apply user timezone to daily aggregation.
7. Compare equivalent time periods.
8. Protect every ratio against division by zero.
9. Keep thresholds configurable.
10. Store evidence for insights.
11. Calculate data completeness.
12. Expose confidence for estimated states.
13. Use normalized chart contracts.
14. Aggregate large time-series data.
15. Recalculate analytics after historical edits.
16. Keep calculations outside UI components.
17. Keep calculations outside chart components.
18. Keep AI outside deterministic calculations.
19. Authenticate every analytics request.
20. Test every important formula.
21. Never invent missing measurements.
22. Never present coaching analytics as medical diagnosis.

---

# 81. Cursor / Agent Rules

When implementing this feature, the coding agent MUST:

1. Read this entire document first.
2. Inspect current AIVO domain structure.
3. Reuse existing Profile domain.
4. Reuse existing Nutrition domain.
5. Reuse existing Workout domain.
6. Reuse MediaPipe-derived workout data.
7. Reuse authentication.
8. Reuse shared date/time utilities.
9. Keep calculation functions pure where practical.
10. Write formula unit tests.
11. Keep chart components presentation-only.
12. Keep threshold configuration outside UI.
13. Validate API schemas.
14. Add loading states.
15. Add empty states.
16. Add error states.
17. Test mobile layouts.
18. Never add AI calls inside metric functions.
19. Never query AI to calculate chart values.
20. Update this document if architecture materially changes.

---

# 82. Implementation Order

```text
1. Analysis types

2. Metric registry

3. Date/time aggregation

4. Body metrics

5. Nutrition metrics

6. Workout metrics

7. MediaPipe movement metrics

8. Training-load metrics

9. Muscle-load metrics

10. Trend engine

11. Period comparison

12. Recovery state

13. Insight engine

14. Analysis APIs

15. Daily metric projection

16. Cache

17. Overview UI

18. Body charts

19. Nutrition charts

20. Workout charts

21. Movement charts

22. Recovery UI

23. AI Coach integration

24. End-to-end tests
```

---

# 83. Definition of Done

## Data

- [ ] Source data remains owned by the original domain.
- [ ] User timezone is respected.
- [ ] Missing data remains missing.
- [ ] Historical edits trigger recalculation.
- [ ] Derived analytics can be rebuilt.

## Body

- [ ] Current weight works.
- [ ] Weight change works.
- [ ] Weight trend works.
- [ ] 7-day moving average works.
- [ ] BMI works.
- [ ] Goal progress works.

## Nutrition

- [ ] Daily calories work.
- [ ] Average calories work.
- [ ] Protein averages work.
- [ ] Calorie adherence works.
- [ ] Protein adherence works.
- [ ] Nutrition charts work.

## Workout

- [ ] Workout frequency works.
- [ ] Workout duration works.
- [ ] Workout completion works.
- [ ] Session load works.
- [ ] Training volume works when load exists.
- [ ] Workout charts work.

## Movement

- [ ] MediaPipe metrics can be analyzed.
- [ ] Valid rep rate works.
- [ ] Movement quality works.
- [ ] Form issues can be aggregated.
- [ ] Form issue trend works.
- [ ] Exercise progress works.

## Muscle State

- [ ] Exercise-to-muscle contribution config exists.
- [ ] Muscle load works.
- [ ] Muscle load UI works.

## Recovery

- [ ] Basic recovery calculation works.
- [ ] Recovery state works.
- [ ] Confidence is exposed.
- [ ] Missing recovery inputs are visible.

## Insights

- [ ] Insights come from deterministic evidence.
- [ ] Evidence is stored.
- [ ] Insights have priority.
- [ ] Overview only shows important insights.

## Charts

- [ ] Line chart exists.
- [ ] Bar chart exists.
- [ ] Stacked bar exists if required by MVP.
- [ ] Progress bar exists.
- [ ] Target lines work.
- [ ] Tooltip works.
- [ ] Loading state works.
- [ ] Empty state works.
- [ ] Error state works.
- [ ] Charts work on mobile.
- [ ] Charts work on web.

## AI Coach

- [ ] Coach consumes calculated Analysis data.
- [ ] Coach does not recalculate deterministic metrics.
- [ ] Coach cannot invent missing measurements.
- [ ] Coach receives confidence information.
- [ ] Coach receives recovery state.
- [ ] Coach receives muscle load.
- [ ] Coach receives nutrition state.
- [ ] Coach receives workout state.
- [ ] Coach receives movement state.
- [ ] Coach recommendations follow deterministic eligibility rules.

---

# 84. Final System Architecture

```text
                 ┌─────────────────┐
                 │      USER       │
                 └────────┬────────┘
                          │
          ┌───────────────┼───────────────┐
          │               │               │
          ▼               ▼               ▼
       PROFILE         NUTRITION        WORKOUT
          │               │               │
          │               │               ▼
          │               │          MEDIAPIPE
          │               │               │
          └───────────────┼───────────────┘
                          │
                          ▼
                ┌─────────────────┐
                │ NORMALIZED DATA │
                └────────┬────────┘
                         │
                         ▼
                ┌─────────────────┐
                │   CALCULATION   │
                │     ENGINE      │
                └────────┬────────┘
                         │
             ┌───────────┼────────────┐
             │           │            │
             ▼           ▼            ▼
          METRICS      TRENDS        STATE
             │           │            │
             └───────────┼────────────┘
                         │
                         ▼
                ┌─────────────────┐
                │ INSIGHT ENGINE  │
                └────────┬────────┘
                         │
            ┌────────────┴────────────┐
            │                         │
            ▼                         ▼
    ┌────────────────┐       ┌────────────────┐
    │ ANALYSIS UI    │       │   AI COACH     │
    │                │       │                │
    │ Charts         │       │ Explanation    │
    │ Trends         │       │ Recommendation │
    │ Information    │       │ Meal           │
    │ Progress       │       │ Exercise       │
    └────────────────┘       └───────┬────────┘
                                     │
                                     ▼
                              ┌──────────────┐
                              │ USER ACTION  │
                              └──────────────┘
```

---

# 85. Responsibility Boundary

This boundary must remain clear.

## Analysis Engine

Responsible for:

```text
Facts

Numbers

Formulas

Aggregations

Comparisons

Trends

Scores

State

Evidence
```

## Visualization

Responsible for:

```text
Charts

Cards

Progress

History

User-readable information
```

## AI Coach

Responsible for:

```text
Explanation

Personalization

Meal recommendation

Exercise recommendation

Recovery recommendation

Next best action
```

---

# 86. Final Principle

The Analysis feature is the numerical truth layer of AIVO.

```text
Analysis
=
Facts
+
Calculations
+
Trends
+
State
+
Evidence
```

AI Coach is the reasoning/personalization layer.

```text
AI Coach
=
Explanation
+
Personalization
+
Recommendation
```

The complete flow:

```text
USER DATA
   ↓
CALCULATE
   ↓
ANALYZE
   ↓
TREND
   ↓
STATE
   ↓
VISUALIZE
   ↓
INSIGHT
   ↓
AI COACH
   ↓
RECOMMENDATION
   ↓
USER ACTION
```

This allows AIVO to understand:

```text
Where is the user now?

How did they get here?

Are they progressing?

Which metrics are improving?

Which metrics need attention?

Which muscle groups need recovery?

Is nutrition matching training?

What exercise should come next?

What meal should come next?
```

without asking an LLM to invent or calculate the underlying data.

# Visualization Technology Stack

AIVO uses platform-specific chart rendering while sharing the same analytics data contracts.

```text
                    Analysis API
                         │
                         ▼
                  ChartData Contract
                         │
               ┌─────────┴─────────┐
               │                   │
               ▼                   ▼
          Expo Mobile          Next.js Web
               │                   │
               ▼                   ▼
        Victory Native          shadcn/ui
               │                   │
               ▼                   ▼
        React Native Skia         Recharts
```

The analytics calculation layer must remain independent from chart libraries.

---

## Mobile Chart Library

For the Expo React Native application use:

```text
victory-native
```

Victory Native is the preferred mobile visualization library for AIVO.

Its current architecture uses:

```text
D3
+
Skia
+
Reanimated
+
Gesture Handler
```

This makes it suitable for interactive fitness analytics such as:

- Weight trends
- Workout history
- Training load
- Movement quality
- Calories
- Protein
- Steps
- Muscle load
- Recovery trends
- Interactive tooltips
- Touch/scrubbing through historical data

Do NOT use a WebView-based web chart library for AIVO mobile analytics.

---

## Mobile Rendering Stack

```text
Victory Native
      ↓
Skia
      ↓
GPU Rendering
```

Interactions:

```text
Touch
   ↓
Gesture Handler
   ↓
Victory Native
   ↓
Reanimated
   ↓
Tooltip / Crosshair / Selection
```

---

## Mobile Dependencies

Use versions compatible with the AIVO Expo SDK.

Conceptually:

```bash
pnpm add victory-native
```

Native dependencies include:

```text
Skia

Reanimated

Worklets

Gesture Handler
```

When installing these dependencies in Expo, prefer:

```bash
npx expo install <package>
```

where applicable so Expo selects versions compatible with the current SDK.

Do NOT blindly copy dependency versions from this feature document.

The coding agent must inspect the current Expo SDK and dependency compatibility first.

---

## Mobile Chart Components

Create reusable AIVO components around Victory Native.

Suggested:

```text
packages/ui-mobile/
└── charts/
    ├── AivoLineChart.tsx
    ├── AivoBarChart.tsx
    ├── AivoAreaChart.tsx
    ├── AivoStackedBarChart.tsx
    ├── AivoProgressChart.tsx
    ├── AivoChartTooltip.tsx
    └── chart.types.ts
```

Do NOT expose Victory Native-specific types to business features.

Feature screens should use AIVO chart contracts.

For example:

```tsx
<AivoLineChart series={weightSeries} target={72} unit="kg" />
```

instead of accessing Victory primitives throughout the application.

---

# Web Chart Library

For the Next.js application use:

```text
shadcn/ui Chart
+
Recharts
```

shadcn/ui's Chart components use Recharts underneath while providing AIVO-friendly composition and theme integration. 【1-d3fb4f】【2-68a722】

Architecture:

```text
Next.js
   ↓
shadcn/ui Chart
   ↓
Recharts
   ↓
SVG
```

Use this for:

- Line charts
- Bar charts
- Area charts
- Stacked charts
- Tooltips
- Legends
- Responsive desktop dashboards

---

## Web Dependencies

```bash
pnpm add recharts
```

If the AIVO web app already uses shadcn/ui:

```bash
pnpm dlx shadcn@latest add chart
```

The current shadcn Chart component uses Recharts v3. 【1-d3fb4f】

---

# Shared Chart Contract

Mobile and web MUST consume the same normalized analytics data.

Do NOT share chart rendering components between platforms.

Share:

```text
Data Types

Metric Types

Chart Series

Formatting Rules

Color Tokens

Units
```

Platform-specific implementation:

```text
Mobile
→ Victory Native

Web
→ Recharts
```

Example:

```ts
export type ChartDataPoint = {
  timestamp: string;
  value: number | null;
};

export type ChartSeries = {
  id: string;
  label: string;
  unit: string;
  data: ChartDataPoint[];
};
```

Advanced contract:

```ts
export type ChartDefinition = {
  type: "line" | "bar" | "area" | "stacked-bar";

  series: ChartSeries[];

  target?: {
    value: number;
    label?: string;
  };

  yDomain?: {
    min?: number;
    max?: number;
  };
};
```

Analysis API should return data that can be mapped into this contract.

---

# Chart Selection by Metric

Use the following default visualizations.

| Metric            | Visualization  | Mobile         | Web      |
| ----------------- | -------------- | -------------- | -------- |
| Weight            | Line           | Victory Native | Recharts |
| Weight MA7        | Line           | Victory Native | Recharts |
| Goal progress     | Progress bar   | Native UI      | shadcn   |
| Calories          | Bar + target   | Victory Native | Recharts |
| Protein           | Bar            | Victory Native | Recharts |
| Macros            | Stacked bar    | Victory Native | Recharts |
| Workout sessions  | Bar            | Victory Native | Recharts |
| Training duration | Bar            | Victory Native | Recharts |
| Training load     | Area/Bar       | Victory Native | Recharts |
| Movement quality  | Line           | Victory Native | Recharts |
| Valid rep rate    | Line           | Victory Native | Recharts |
| Form issues       | Horizontal bar | Victory Native | Recharts |
| Steps             | Bar            | Victory Native | Recharts |
| Recovery          | Line/State     | Victory Native | Recharts |
| Muscle load       | Horizontal bar | Victory Native | Recharts |

---

# Weight Visualization

Use:

```text
Line Chart
```

Series:

```text
Raw Weight

7-Day Moving Average

Goal
```

Concept:

```text
Weight

80 ┤ ●
79 ┤   ●
78 ┤      ●
77 ┤         ●──●
76 ┤              ●
75 ┤
74 ┼────────────────────
   └──────────────────────
     Nov 1        Nov 30

──── Actual

━━━━ 7-day trend

- - - Goal: 72 kg
```

Recommended interaction:

```text
Touch chart
      ↓
Crosshair
      ↓
Nearest point
      ↓
Tooltip

76.8 kg
Nov 14
```

---

# Calorie Visualization

Use:

```text
Daily Bar Chart
+
Calorie Target
```

Concept:

```text
2200 ┤
2000 ┤             █
1900 ┼────────── TARGET ───────
1800 ┤ █      █         █
1600 ┤    █
     └──────────────────────────
      Mon Tue Wed Thu Fri
```

Tooltip:

```text
Wednesday

Calories
1,760 kcal

Target
1,900 kcal

Difference
-140 kcal
```

---

# Protein Visualization

Use:

```text
Bar Chart
+
Target Line
```

Example:

```text
150 ┤
130 ┼──────── TARGET ──────
120 ┤ █         █
100 ┤ █    █    █
 80 ┤      █
    └─────────────────────
      M    T    W    T
```

---

# Training Load Visualization

Use:

```text
Area Chart
```

or:

```text
Bar + Moving Average
```

Example:

```text
LOAD

900 ┤               ●
800 ┤            ● / \
700 ┤       ●───●     ●
600 ┤   ●──●
500 ┤
    └──────────────────────
      W1 W2 W3 W4 W5 W6
```

Allow:

```text
7D

30D

3M

6M
```

---

# Movement Quality Visualization

Use:

```text
Line Chart
```

Example:

```text
100 ┤
 90 ┤                    ●
 85 ┤              ●
 80 ┤         ●
 75 ┤    ●
 70 ┤
    └────────────────────────

      Workout Sessions
```

Tooltip:

```text
Squat Session

Movement Quality
89 / 100

Valid Reps
92%

Main Issue
Insufficient Depth
```

---

# Form Issue Visualization

Use:

```text
Horizontal Bar
```

Example:

```text
Insufficient depth

████████████ 12


Knee alignment

███████ 7


Too fast

█████ 5
```

Do NOT use pie charts for form issue trend analysis.

Bars make comparison easier.

---

# Muscle Load Visualization

MVP:

```text
Horizontal Muscle Load Bars
```

Example:

```text
Quadriceps

██████████  HIGH


Glutes

████████░░  HIGH


Hamstrings

█████░░░░░  MODERATE


Chest

███░░░░░░░  LOW
```

Do not build a complex anatomical 3D body visualization for MVP.

---

# Future Body Heatmap

Phase 2 may introduce an anatomical body heatmap.

Architecture:

```text
Muscle Load Data
      ↓
Muscle ID Mapping
      ↓
Body SVG / Skia Model
      ↓
Dynamic Muscle Color
```

Example:

```text
quadriceps = high

glutes = high

hamstrings = medium

chest = low
```

For Mobile:

```text
Skia
```

may render the muscle overlay.

For Web:

```text
SVG
```

is preferable.

Do NOT use an AI-generated body image for analytical visualization.

Muscle regions must map deterministically to known anatomical regions.

---

# Recovery Visualization

Do not depend only on a single circular score.

Prefer:

```text
Current State
+
History
+
Reasons
```

Example:

```text
RECOVERY

Current

MODERATE

────────────────────

Mon   ● READY

Tue   ● READY

Wed   ● MODERATE

Thu   ● RECOVERY

Fri   ● MOSTLY READY
```

Reasons:

```text
High quadriceps load

Heavy workout yesterday

Protein target missed
```

---

# Tooltip System

Create one common AIVO tooltip contract.

```ts
type ChartTooltipData = {
  title: string;

  timestamp?: string;

  entries: {
    label: string;
    value: string;
    color?: string;
  }[];
};
```

Example:

```text
NOV 14

Weight
76.8 kg

7-day average
77.1 kg

Change
-0.3 kg
```

Mobile:

```text
Touch / Drag
```

Web:

```text
Hover / Focus / Touch
```

---

# Chart Theme

Charts must use AIVO design tokens.

Do NOT hardcode random colors into each feature.

Example:

```ts
const chartColors = {
  primary: "var(--aivo-primary)",

  positive: "var(--aivo-success)",

  warning: "var(--aivo-warning)",

  negative: "var(--aivo-danger)",

  neutral: "var(--aivo-neutral)",

  target: "var(--aivo-target)",

  grid: "var(--aivo-chart-grid)",
};
```

Mobile should map the same semantic names to native colors.

---

# Health Visualization Colors

Do NOT automatically interpret:

```text
Red = bad

Green = good
```

for every metric.

Example:

Weight:

```text
Weight increasing
```

may be positive for muscle-gain users and negative for fat-loss users.

Color state must depend on:

```text
User Goal
+
Metric State
```

not raw direction.

---

# Chart Accessibility

Charts must not rely only on visual presentation.

Every chart should also have a text summary.

Example:

```text
Weight

Current:
76.8 kg

30-day change:
-1.6 kg

Trend:
Decreasing
```

Web charts should support keyboard-accessible information where practical.

Mobile should expose meaningful accessibility labels.

---

# Chart Performance

Do NOT pass unlimited historical points into rendering libraries.

Suggested resolution:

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
Monthly
```

Example:

```text
10 years of weight history

DO NOT:

Render thousands of raw measurements.

DO:

Aggregate server-side
→ monthly/weekly time series
→ chart
```

---

# Mobile Performance

Because Victory Native uses Skia/Reanimated for its current high-performance React Native stack, it is appropriate when AIVO later adds interactive gestures and denser fitness series. 【3-f49c4e】【4-eb1f60】

Avoid React rerenders on every chart gesture.

Interaction state should stay within the chart/animation system where possible.

---

# Visualization Component Boundary

Correct:

```text
Analysis API
      ↓
ChartData
      ↓
AivoWeightChart
      ↓
Victory Native / Recharts
```

Incorrect:

```text
AivoWeightChart
      ↓
Fetch D1
      ↓
Calculate moving average
      ↓
Calculate trend
      ↓
Render
```

Chart components must NEVER contain analytics business logic.

---

# Recommended Package Structure

Shared:

```text
packages/
└── analytics-types/
    ├── chart.types.ts
    ├── metric.types.ts
    └── analysis.types.ts
```

Mobile:

```text
apps/mobile/
└── features/
    └── analysis/
        ├── components/
        │   ├── charts/
        │   │   ├── WeightChart.tsx
        │   │   ├── NutritionChart.tsx
        │   │   ├── TrainingLoadChart.tsx
        │   │   ├── MovementQualityChart.tsx
        │   │   └── MuscleLoadChart.tsx
        │   │
        │   └── cards/
        │       ├── MetricCard.tsx
        │       ├── InsightCard.tsx
        │       └── RecoveryCard.tsx
        │
        └── screens/
            ├── AnalysisScreen.tsx
            ├── BodyAnalysisScreen.tsx
            ├── NutritionAnalysisScreen.tsx
            ├── WorkoutAnalysisScreen.tsx
            └── MovementAnalysisScreen.tsx
```

Web:

```text
apps/web/
└── features/
    └── analysis/
        ├── charts/
        │   ├── WeightChart.tsx
        │   ├── NutritionChart.tsx
        │   ├── TrainingLoadChart.tsx
        │   └── MovementQualityChart.tsx
        │
        └── components/
```

Chart renderer is platform-specific.

Analytics contracts remain shared.

---

# Visualization Engineering Rules

1. Mobile charts should use Victory Native.
2. Web charts should use shadcn/ui Chart + Recharts.
3. Do not use WebView charts on mobile.
4. Do not calculate metrics inside chart components.
5. Mobile and web must consume the same normalized data contracts.
6. Keep visualization code platform-specific.
7. Keep analytics math platform-independent.
8. Downsample/aggregate historical datasets before rendering.
9. Every chart requires an empty state.
10. Every chart requires a loading state.
11. Every chart requires an error state.
12. Every chart needs a textual summary for accessibility.
13. Chart colors must use semantic AIVO design tokens.
14. Metric meaning determines status color, not raw direction alone.
15. Tooltips must use consistent formatting.
16. Units must come from normalized Analytics data.
17. Do not use AI-generated graphics for analytical charts.
18. Anatomical muscle visualizations must use deterministic mappings.
19. Verify Expo SDK compatibility before installing Victory Native dependencies.
20. Do not expose chart-library-specific types outside visualization components.

---

# Appendix A. Implementation Notes (2026-11-14)

This section records the differences between the implementation and the
specification above, and the reasons for those differences. The complete
implementation notes live in `docs/features/analysis-implementation.md`.

## A.1 Architecture Placement

```text
packages/types/src/analysis.ts              Shared contracts
packages/validation/src/analysis.ts         Request validation
packages/analytics/src/*                   The pure calculation layer
apps/api/src/db/repositories/body.repository.ts   The measurements of the weight
apps/api/src/features/analysis/             Domain layer + route layer
apps/api/src/features/body/                The endpoints of the measurements
apps/web/src/features/analysis/             The dashboard and the charts
apps/mobile/src/features/analysis/          The screen and the charts
packages/i18n/src/dictionaries/analysis.ts  The copy, in `vi` and `en`
```

The dependency direction stays `mobile / web → API → service → repository → D1`.
The clients never calculate a metric, a trend or a moving average.

## A.2 Differences From The Specification

1. **The route prefix is `/analysis`, not `/api/analysis`.** The API is mounted
   at the root of the Worker, so the routes are `/analysis/*` and
   `/body/measurements`. The clients build the url from `API_BASE_URL`, so the
   prefix never appears in the clients.
2. **The measurements live in the `body_weight_measurement` table.** The
   measurements are data, so the body feature owns them and the analysis only
   reads them through the repository. The migration is
   `apps/api/migrations/0005_aivo_analysis.sql`.
3. **The timezone of the client travels with the request.** The `tz` query
   parameter carries the IANA timezone of the calendar of the client, because
   the server cannot know the calendar of the user. The server never uses its
   own timezone.
4. **The charts live next to the feature that uses them.** The specification
   suggests a `packages/ui-mobile/charts` folder, but the charts of the mobile
   app depend on `victory-native` and on `@shopify/react-native-skia`, which are
   native dependencies of the app. A shared package would force the web app to
   install them as well. Both clients keep their own wrapper, so the feature
   screens still never see a library type.
5. **The mobile charts use a slot per series.** Victory Native infers the keys
   of the axes from the shape of the data, so the rows of a chart carry a fixed
   set of columns (`s0` to `s3`) instead of the id of the series. The mapping
   lives in `apps/mobile/src/features/analysis/charts/chart-data.ts`.
6. **The goal progress is measured against the weight of the onboarding.** The
   origin of the goal is read from the profile of the onboarding, and it falls
   back to the oldest measurement of the user when the profile does not carry
   one.
7. **The insights are written by the server.** The copy of an insight is part
   of the response of the API, so the web and the mobile app show the same
   sentence and the AI Coach can reuse it.
8. **Not implemented in the MVP**: the body heatmap, the per-muscle anatomical
   view, the step and activity trends, the habit consistency, the exercise
   progress of a single exercise and the downsampling of long ranges. The
   contracts of these metrics are reserved in `packages/types`, so the clients
   never have to change when they arrive.
