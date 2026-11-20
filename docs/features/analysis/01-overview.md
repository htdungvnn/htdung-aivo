> [AIVO — Analysis & Insights Feature Design](README.md) · Part 1 of 11 · [Next →](02-weight-trend-chart.md)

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

[AIVO — Analysis & Insights Feature Design](README.md) · Part 1 of 11 · [Next →](02-weight-trend-chart.md)
