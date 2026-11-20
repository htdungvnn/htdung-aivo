> [AIVO Dashboard Feature](README.md) · Part 1 of 5 · [Next →](02-workout-duration.md)

# 1. Overview

The AIVO Dashboard is the primary screen displayed after a user successfully logs in.

The dashboard acts as the user's personal wellness command center.

It aggregates information from:

- User Profile
- Onboarding Goals
- Workout Tracking
- Exercise / Pose Detection
- Nutrition Tracking
- Meal Planning
- Body Measurements
- Activity History
- AI Coach
- Health Analysis
- User Goals
- Progress History

The dashboard must transform raw wellness data into visual, actionable information.

The dashboard should answer four questions immediately:

1. How am I doing today?
2. Am I progressing toward my goals?
3. What should I do next?
4. Is there anything that needs attention?

---

# 2. Goals

The dashboard should:

- Give the user an immediate health/wellness overview.
- Visualize historical data using charts.
- Show progress toward personal goals.
- Compare current performance with historical performance.
- Surface trends instead of only raw numbers.
- Show workout and nutrition information together.
- Provide AI-generated insights.
- Recommend the next useful action.
- Allow navigation into detailed analytics.
- Work with incomplete data.
- Avoid overwhelming the user with too many metrics.

---

# 3. Non-Goals

The dashboard should NOT:

- Diagnose diseases.
- Replace professional medical advice.
- Display every collected metric simultaneously.
- Perform expensive AI inference every time the screen renders.
- Upload continuous camera or pose video data.
- Present estimates as exact medical measurements.
- Make medical claims from fitness/wellness trends.

---

# 4. Entry Flow

```text
User opens AIVO
        ↓
Authentication check
        ↓
Not authenticated
        ↓
Login
        ↓
Authenticated
        ↓
Has completed onboarding?
        ↓
   ┌────┴────┐
   │         │
  NO        YES
   │         │
Onboarding  Dashboard
             ↓
      Load user summary
             ↓
       Render widgets
             ↓
      Load chart/history
             ↓
      Load AI insights
```

---

# 5. Dashboard Information Architecture

```text
Dashboard
│
├── Header
│   ├── Greeting
│   ├── Date
│   ├── Notification
│   └── Profile Avatar
│
├── AI Daily Brief
│
├── Today's Health Overview
│   ├── Activity
│   ├── Calories
│   ├── Workout
│   └── Nutrition
│
├── Goal Progress
│
├── Body Progress
│
├── Activity Analytics
│
├── Workout Analytics
│
├── Nutrition Analytics
│
├── Recovery / Wellness
│
├── AI Insights
│
├── Recommended Actions
│
└── Recent Activity
```

---

# 6. Dashboard Layout

## 6.1 Desktop / Web

```text
┌──────────────────────────────────────────────────────────────────────┐
│ AIVO        Dashboard     Analysis      Coach            Profile    │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│ Good morning                                                        │
│ Here's your wellness overview.                                      │
│                                                                      │
│ ┌──────────────────────────────────────────────────────────────────┐ │
│ │ 🤖 AI Daily Brief                                               │ │
│ │ Good progress this week. Protein intake is below your target.   │ │
│ │ [View Recommendations]                                          │ │
│ └──────────────────────────────────────────────────────────────────┘ │
│                                                                      │
│ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐     │
│ │ Activity    │ │ Calories    │ │ Workout     │ │ Nutrition   │     │
│ │ 7,420 steps │ │ 1,840 kcal  │ │ 42 min      │ │ 78% target  │     │
│ │ ↑ 12%       │ │ 68% goal    │ │ 3 exercises │ │ Protein ↓   │     │
│ └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘     │
│                                                                      │
│ ┌─────────────────────────────┐ ┌──────────────────────────────────┐ │
│ │ Weight Progress             │ │ Goal Progress                    │ │
│ │                             │ │                                  │ │
│ │      LINE CHART             │ │       PROGRESS RINGS             │ │
│ │                             │ │                                  │ │
│ │ 7D   30D   3M   1Y          │ │ Calories  Workout  Nutrition     │ │
│ └─────────────────────────────┘ └──────────────────────────────────┘ │
│                                                                      │
│ ┌─────────────────────────────┐ ┌──────────────────────────────────┐ │
│ │ Activity                    │ │ Nutrition                        │ │
│ │                             │ │                                  │ │
│ │       BAR CHART             │ │     CALORIE / MACRO CHART        │ │
│ │                             │ │                                  │ │
│ └─────────────────────────────┘ └──────────────────────────────────┘ │
│                                                                      │
│ ┌──────────────────────────────────────────────────────────────────┐ │
│ │ 🤖 AI Insights                                                  │ │
│ │ • Workout consistency improved                                  │ │
│ │ • Protein intake is below target                                │ │
│ │ • Weight trend is moving toward your goal                       │ │
│ └──────────────────────────────────────────────────────────────────┘ │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

---

# 7. Dashboard Summary Cards

## Activity

Display:

- Steps today
- Daily goal
- Goal percentage
- Difference from yesterday
- Difference from 7-day average

```text
Activity

7,420
/ 10,000 steps

74%

↑ 12% vs yesterday
```

## Calories

```text
Calories

1,840 kcal
Target: 2,400

560 kcal remaining
```

## Workout

```text
Workout

42 min

5 / 6 exercises

83% complete
```

## Nutrition

```text
Nutrition

78%

Protein   112 / 150 g
Carbs     210 / 260 g
Fat        55 / 70 g
```

---

# 8. Goal Progress

Support goals including:

- Lose weight
- Gain weight
- Build muscle
- Improve fitness
- Improve nutrition
- Maintain weight
- Improve workout consistency

Example:

```text
Goal

Lose Weight

Start
82.4 kg

Current
79.8 kg

Target
75 kg

Progress
35%

82.4 kg ━━━━━━━●━━━━━━━━━━━━ 75 kg
               ↑
             79.8
```

---

# 9. Body Progress Chart

Use a line chart.

Supported metrics:

- Weight
- BMI
- Body fat percentage
- Muscle mass
- Waist measurement

Only display metrics for which actual data exists.

Controls:

```text
Metric

[Weight ▼]

Period

[7D] [30D] [3M] [6M] [1Y] [ALL]
```

Example:

```text
Weight

82 ┤●
81 ┤ ╲
80 ┤  ●╲
79 ┤     ●──●
78 ┤
   └────────────────
     W1 W2 W3 W4 W5

Current
79.8 kg

30-day change
-1.4 kg

Trend
↓ 1.7%
```

---

# 10. Weight vs Target

Use:

- Solid line → actual
- Dashed line → target trajectory

```text
Weight

82 ┤●
81 ┤ ╲
80 ┤  ●╲
79 ┤     ●
78 ┤      ╲
77 ┤       ●
76 ┤        · · ·
75 ┤              Target
   └──────────────────────
```

The chart answers:

> Am I moving toward my goal at the expected pace?

---

# 11. Activity Chart

Use a weekly bar chart.

```text
Daily Activity

Steps

10k ┤        █
 8k ┤ █      █     █
 6k ┤ █  █   █  █  █
 4k ┤ █  █ █ █  █  █ █
 2k ┤ █  █ █ █  █  █ █
    └──────────────────
     M  T W T  F  S S

Weekly average

7,820 steps/day

↑ 8.4% vs last week
```

Display:

- Daily steps
- Goal line
- Weekly average
- Previous week comparison

---

# 12. Workout Frequency

Use a calendar heatmap.

```text
Workout Consistency

Mon    ●
Tue    ●
Wed    ○
Thu    ●
Fri    ●
Sat    ○
Sun    ●

5 workouts

Goal: 4 workouts/week

✓ Goal achieved
```

Longer period:

```text
      Mon Tue Wed Thu Fri Sat Sun

W1     ■   ■   □   ■   □   ■   □
W2     ■   □   ■   ■   ■   □   □
W3     ■   ■   ■   □   ■   ■   □
W4     □   ■   ■   ■   ■   □   ■
```

---

[AIVO Dashboard Feature](README.md) · Part 1 of 5 · [Next →](02-workout-duration.md)
