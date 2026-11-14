# AIVO Dashboard Feature

**File:** `docs/features/dashboard.feature.md`
**Status:** Implemented
**Platforms:** Web + Mobile
**Feature:** Authenticated User Dashboard

> The MVP of Section 51 is implemented. The implementation notes live in
> [`docs/features/dashboard-implementation.md`](./dashboard-implementation.md).

---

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

# 13. Workout Duration

```text
Workout Duration

60 ┤       █
50 ┤       █
40 ┤ █     █      █
30 ┤ █  █  █   █  █
20 ┤ █  █  █   █  █
10 ┤ █  █  █   █  █
   └────────────────
     M  T  W  T  F
```

Metrics:

- Workout duration
- Weekly total
- Average session duration

---

# 14. Exercise Performance

```text
Exercise Progress

Squat

Week 1    30 reps
Week 2    36 reps
Week 3    42 reps
Week 4    48 reps

↑ 60% since Week 1
```

Possible metrics:

- Repetitions
- Sets
- Duration
- Weight
- Range of motion
- Form score
- Completion rate

---

# 15. Exercise Form Analytics

Data comes from the offline pose/action detection engine.

Raw workout video should not be required.

```text
Squat Form

Average Form Score

87 / 100

Correct reps
42

Incorrect reps
6

Most common issue
Knee alignment
```

Trend:

```text
Form Accuracy

100 ┤        ●
 90 ┤    ●       ●
 80 ┤ ●
 70 ┤
    └────────────────
      W1  W2  W3  W4
```

---

# 16. Nutrition Overview

```text
Calories

Consumed
1,840 kcal

Target
2,400 kcal

Remaining
560 kcal

██████████████░░░░░

77%
```

---

# 17. Macronutrients

Prefer progress bars.

```text
Protein

112 / 150 g

██████████████░░░░░░ 75%

Carbohydrate

210 / 260 g

████████████████░░░░ 81%

Fat

55 / 70 g

████████████████░░░░ 79%
```

Optional macro distribution:

```text
Protein   30%
Carbs     45%
Fat       25%
```

Do not use a pie chart as the only representation because absolute targets are more important than percentages.

---

# 18. Calorie History

Use a combined bar + target line chart.

```text
Calories

2600 ┤             ───── Target
2400 ┤ ────────────────────────
2200 ┤      █
2000 ┤ █    █        █
1800 ┤ █ █  █  █  █ █
1600 ┤ █ █  █  █  █ █ █
     └──────────────────
       M T  W  T F S  S
```

Support:

- Consumed calories
- Target calories
- Optional burned calories

---

# 19. Nutrition Consistency

```text
Nutrition Goal

This week
5 / 7 days on target

71%

Previous week
57%

↑ 14 percentage points
```

---

# 20. AI Daily Brief

Example:

```text
🤖 AIVO Daily Brief

Your workout consistency is improving.

You completed 4 workouts this week versus
3 workouts last week.

Your average protein intake is still below
your current target.

Today:

• Complete your scheduled upper-body workout
• Aim for ~38 g more protein
• Stay within your remaining calorie target
```

The AI brief must be:

- Short
- Evidence-based
- Actionable
- Based on actual available data
- Non-medical
- Personalized using user goals

---

# 21. AI Insights

AI insights explain trends rather than repeat raw values.

Bad:

```text
You consumed 112 g protein.
```

Good:

```text
Your average protein intake during the last
7 days is below your current daily target.
```

Example:

```text
AI Insights

💪 Training

Workout consistency increased compared
with the previous week.

🥗 Nutrition

Protein intake has been below your target
on 4 of the last 7 tracked days.

📈 Progress

Your recent weight trend is moving toward
your current goal.

🎯 Recommendation

Prioritize protein intake and complete
today's planned workout.
```

---

# 22. Recommended Actions

```text
Recommended For You

┌───────────────────────┐
│ Today's Workout       │
│                       │
│ Upper Body            │
│ 42 minutes            │
│                       │
│ [Start Workout]       │
└───────────────────────┘

┌───────────────────────┐
│ Nutrition             │
│                       │
│ Protein remaining     │
│ ~38 g                 │
│                       │
│ [View Meal Ideas]     │
└───────────────────────┘
```

Possible actions:

- Start workout
- Continue workout
- Log meal
- Scan meal
- View meal plan
- Update weight
- Talk to AI Coach
- Review analysis

---

# 23. Dashboard Time Filters

```text
7D
30D
3M
6M
1Y
ALL
```

Recommended defaults:

```text
Dashboard summary → Today
Activity          → 7D
Nutrition         → 7D
Workout           → 30D
Body metrics      → 3M
```

---

# 24. Chart Interaction

## Web

- Hover → tooltip
- Click data point → detail
- Drag / zoom where appropriate

## Mobile

- Tap → tooltip
- Horizontal swipe → history
- Long press → inspect data point

Example:

```text
Nov 12

Weight
79.8 kg

Change
-0.3 kg
```

---

# 25. Comparison Engine

Supported comparisons:

```text
Today
vs
Yesterday

This Week
vs
Previous Week

Last 30 Days
vs
Previous 30 Days

Current
vs
Goal

Current
vs
Baseline
```

Example:

```text
Workout

This week
4 sessions

Last week
3 sessions

+33%
```

If previous value is zero, never produce a misleading percentage.

Use:

```text
+1 session
```

instead.

---

# 26. Trend Detection

Trend calculation should remain deterministic.

```text
IMPROVING
STABLE
DECLINING
INSUFFICIENT_DATA
```

Example:

```json
{
  "metric": "weight",
  "direction": "down",
  "trend": "IMPROVING",
  "period": "30d"
}
```

Interpretation depends on the user's goal.

```text
Goal: Lose weight

Weight ↓
→ Positive progress

Goal: Gain weight

Weight ↓
→ Negative progress
```

---

# 27. AIVO Daily Score

AIVO may calculate a simple wellness/progress score.

```text
Today

82 / 100

Activity       85
Workout        90
Nutrition      76
Consistency    81
```

Requirements:

- Never call it a medical health score.
- Expose contributing components.
- Missing data must not automatically reduce the score.
- Avoid pretending the score has medical precision.

Recommended name:

```text
AIVO Daily Score
```

---

# 28. Data Model

Example dashboard response:

```json
{
  "date": "2026-11-14",

  "user": {
    "goal": "lose_weight"
  },

  "today": {
    "steps": 7420,
    "stepGoal": 10000,

    "caloriesConsumed": 1840,
    "calorieTarget": 2400,

    "workoutMinutes": 42,

    "nutritionScore": 78
  },

  "goals": {
    "weight": {
      "start": 82.4,
      "current": 79.8,
      "target": 75
    }
  },

  "nutrition": {
    "protein": {
      "consumed": 112,
      "target": 150
    },

    "carbs": {
      "consumed": 210,
      "target": 260
    },

    "fat": {
      "consumed": 55,
      "target": 70
    }
  },

  "workout": {
    "sessionsThisWeek": 4,
    "minutesThisWeek": 168
  }
}
```

All numeric values above are example data only.

---

# 29. Backend Architecture

```text
Mobile / Web
      │
      ▼
Dashboard API
      │
      ├── User Profile
      ├── Goals
      ├── Body Metrics
      ├── Workout Data
      ├── Nutrition Data
      └── Analysis Data
      │
      ▼
Aggregation Layer
      │
      ├── Daily Aggregation
      ├── Weekly Aggregation
      ├── Monthly Aggregation
      └── Trend Calculation
      │
      ▼
Dashboard Response
      │
      ▼
Charts + AI Insights
```

---

# 30. Dashboard API

Main endpoint:

```http
GET /api/dashboard
```

Parameters:

```text
date
timezone
period
```

Example:

```http
GET /api/dashboard?period=7d
```

The client should NOT make dozens of requests just to render the initial dashboard.

Use an aggregated dashboard endpoint for primary data.

Detailed analytics may use:

```http
GET /api/analytics/body
GET /api/analytics/workouts
GET /api/analytics/nutrition
GET /api/analytics/activity
```

---

# 31. Dashboard Loading Strategy

```text
Request
   ↓
Dashboard Shell
   ↓
Summary Cards
   ↓
Primary Charts
   ↓
Secondary Analytics
   ↓
AI Insight
```

Never block the entire dashboard while waiting for AI generation.

---

# 32. AI Insight Architecture

Do NOT regenerate an expensive AI response every time the user reloads the dashboard.

```text
New user data
      ↓
Update aggregates
      ↓
Determine whether insight is stale
      ↓
Generate insight if required
      ↓
Store insight
      ↓
Dashboard reads cached insight
```

Possible triggers:

- Workout completed
- Meal logged
- Weight updated
- Daily analysis
- Significant trend detected

---

# 33. Empty States

## Weight

```text
Weight Progress

No progress data yet.

Add your first measurement to start
tracking your progress.

[Add Weight]
```

## Workout

```text
Workout Analytics

Complete your first workout to see
your training history.

[Start Workout]
```

## Nutrition

```text
Nutrition

No meals logged today.

[Scan Meal]

[Log Manually]
```

Do not render meaningless empty charts.

---

# 34. Insufficient Data

The system must distinguish:

```text
NO_DATA
```

from:

```text
NO_CHANGE
```

and:

```text
INSUFFICIENT_DATA
```

For example:

One weight measurement means:

```text
INSUFFICIENT_DATA
```

not:

```text
Weight trend = stable
```

---

# 35. Stale Data

Where appropriate:

```text
Activity

7,420 steps

Updated 5 min ago
```

Future external integration:

```text
Last synced
18:32
```

---

# 36. Error Handling

Widgets fail independently.

Correct:

```text
Dashboard
├── Activity ✓
├── Workout ✓
├── Weight ✓
├── Nutrition ✕
└── AI Insight ✓
```

Error state:

```text
Nutrition data is temporarily unavailable.

[Retry]
```

One failed widget must never crash the entire dashboard.

---

# 37. Mobile Dashboard

Mobile should prioritize information and actions rather than simply shrinking desktop UI.

Order:

```text
Daily Brief
     ↓
Today's Summary
     ↓
Goal Progress
     ↓
Recommended Action
     ↓
Primary Chart
     ↓
Nutrition
     ↓
Workout
     ↓
AI Insights
```

Example:

```text
┌─────────────────────────┐
│ Good morning 👋         │
│ Nov 14                  │
├─────────────────────────┤
│                         │
│ 🤖 AIVO Daily Brief    │
│                         │
│ You're progressing...  │
│                         │
├─────────────────────────┤
│ Today                   │
│                         │
│ Activity    Calories    │
│ 7,420       1,840       │
│                         │
│ Workout     Nutrition   │
│ 42 min      78%         │
├─────────────────────────┤
│                         │
│ Weight Progress         │
│                         │
│      LINE CHART         │
│                         │
│ 7D  30D  3M  1Y         │
├─────────────────────────┤
│                         │
│ Goal Progress           │
│                         │
│ 79.8 → 75 kg            │
│                         │
├─────────────────────────┤
│                         │
│ Today's Workout         │
│ Upper Body · 42 min     │
│                         │
│ [ Start Workout ]       │
├─────────────────────────┤
│                         │
│ Nutrition               │
│                         │
│ Protein ███████░        │
│ Carbs   ████████░       │
│ Fat     ████████░       │
│                         │
├─────────────────────────┤
│                         │
│ 🤖 AI Insights         │
│                         │
│ View full analysis →    │
└─────────────────────────┘

   Home   Plan   +   Coach   Me
```

---

# 38. Desktop Dashboard

Recommended:

```text
12-column grid
```

Layout:

```text
Summary Cards
3 + 3 + 3 + 3

Body Progress
8 columns

Goal Progress
4 columns

Activity
6 columns

Nutrition
6 columns

Workout
6 columns

AI Insights
6 columns
```

---

# 39. Navigation

Web:

```text
Dashboard
Plan
Workout
Nutrition
Analysis
AI Coach
Profile
```

Mobile:

```text
Home
Plan
Workout
Coach
Profile
```

---

# 40. Dashboard → Analysis

Dashboard provides summaries.

Analysis provides deep analytics.

```text
Dashboard

Weight
79.8 kg
↓ 1.4 kg

[View Analysis]

        ↓

Analysis

Weight History
Body Composition
Trend Analysis
Goal Projection
Correlations
AI Interpretation
```

Do NOT duplicate the whole Analysis feature inside Dashboard.

---

# 41. Dashboard → AI Coach

Dashboard provides:

```text
Insight
Recommendation
Next Action
```

AI Coach provides:

```text
Conversation
Explanation
Planning
Questions
Adaptive Coaching
```

Example:

```text
Dashboard

Protein intake below target.

[Ask AIVO]

        ↓

AI Coach

How can I reach my protein target
with food under my daily budget?
```

Relevant dashboard context may be passed into AI Coach.

---

# 42. Dashboard → Workout

```text
Dashboard
   ↓
Today's Workout
   ↓
Start Workout
   ↓
Workout Session
   ↓
VisionCamera
   ↓
Native Pose Detection
   ↓
Local Exercise Engine
   ↓
Realtime Feedback + TTS
   ↓
Workout Completed
   ↓
Store Workout Summary
   ↓
Recalculate Metrics
   ↓
Dashboard Updates
```

Pose/action detection remains on-device.

Dashboard uses derived workout metrics instead of raw video.

---

# 43. Dashboard → Nutrition

```text
Dashboard
   ↓
Nutrition
   ↓
Scan Meal
   ↓
Nutrition Feature
   ↓
Image Analysis
   ↓
User Confirms Food
   ↓
Nutrition Data Stored
   ↓
Recalculate Daily Totals
   ↓
Dashboard Updates
```

---

# 44. Privacy

Dashboard contains potentially sensitive wellness information.

Requirements:

- Dashboard API requires authentication.
- Users access only their own data.
- Raw workout camera frames are not sent to Dashboard.
- Avoid permanently storing meal images unless necessary.
- Store only necessary pose/workout derived information.
- Do not expose wellness information through public URLs.
- Do not store sensitive values in client logs.
- AI requests contain only context necessary for generating the requested insight.

---

# 45. Performance

Targets:

```text
Dashboard shell:

< 1 second perceived load where cached

Summary:

< 2 seconds under normal network conditions

Charts:

Progressive loading

AI insight:

Must NOT block dashboard rendering
```

Prefer cached aggregate values for historical dashboard metrics.

---

# 46. Accessibility

Charts must NOT depend on color alone.

Every chart requires:

- Accessible title
- Text summary
- Values available to screen readers
- Sufficient contrast
- Labels / tooltips
- Alternative textual representation

Example:

```text
Weight Trend

Current:
79.8 kg

30-day change:
-1.4 kg

Direction:
Decreasing
```

---

# 47. Chart Mapping

| Information          | Visualization          |
| -------------------- | ---------------------- |
| Weight history       | Line Chart             |
| Body fat history     | Line Chart             |
| Muscle mass          | Line Chart             |
| Daily steps          | Bar Chart              |
| Calorie history      | Bar + Target Line      |
| Macronutrient target | Progress Bars          |
| Workout duration     | Bar Chart              |
| Workout frequency    | Calendar Heatmap       |
| Exercise performance | Line Chart             |
| Form accuracy        | Line Chart             |
| Goal completion      | Progress Bar / Ring    |
| Weight vs target     | Line + Target Line     |
| Weekly comparison    | Bar Chart              |
| Daily Score          | Segmented Ring / Gauge |

---

# 48. Chart Architecture

AIVO supports:

```text
React Native
+
Web
```

Do not force both platforms to use exactly the same rendering implementation.

Share:

- Metric definitions
- Aggregation
- Trends
- Chart domain models
- Formatting
- Business logic

Keep actual rendering platform-specific.

Suggested structure:

```text
packages/
│
├── analytics/
│   ├── metrics/
│   ├── trends/
│   ├── aggregation/
│   └── chart-models/
│
├── ui/
│
apps/
│
├── mobile/
│
└── web/
```

Shared chart model:

```ts
type TimeSeriesPoint = {
  timestamp: string;
  value: number;
};

type MetricSeries = {
  metric: string;
  unit: string;
  points: TimeSeriesPoint[];
};
```

---

# 49. Component Structure

```text
DashboardScreen
│
├── DashboardHeader
│
├── DailyBriefCard
│
├── TodaySummary
│   ├── ActivityCard
│   ├── CaloriesCard
│   ├── WorkoutCard
│   └── NutritionCard
│
├── GoalProgressCard
│
├── BodyProgressCard
│   └── MetricLineChart
│
├── ActivityCard
│   └── ActivityBarChart
│
├── WorkoutAnalyticsCard
│   ├── WorkoutFrequencyChart
│   └── WorkoutDurationChart
│
├── NutritionAnalyticsCard
│   ├── CaloriesChart
│   └── MacroProgress
│
├── AIInsightCard
│
├── RecommendationCard
│
└── RecentActivityList
```

---

# 50. Dashboard State

```ts
type DashboardState = "loading" | "ready" | "partial" | "empty" | "error";
```

Widget state:

```ts
type WidgetState =
  "loading" | "ready" | "empty" | "insufficient-data" | "error";
```

---

# 51. MVP Scope

Do not implement every analytics feature immediately.

## Row 1

```text
Activity
Calories
Workout
Nutrition
```

## Row 2

```text
Weight / Body Progress Chart
Goal Progress
```

## Row 3

```text
Activity Chart
Nutrition / Macro Progress
```

## Row 4

```text
Workout Progress
```

## Row 5

```text
AI Daily Insight
Recommended Next Action
```

MVP periods:

```text
7D
30D
3M
1Y
```

---

# 52. Phase 2

Add:

- Workout heatmap
- Exercise-specific analytics
- Form accuracy history
- Goal projections
- Advanced body composition
- More historical comparisons
- Custom dashboard widgets
- Dashboard personalization
- Health platform integrations
- Deeper AI correlations

---

# 53. Future Integrations

Architecture should leave room for:

```text
Apple HealthKit
Google Health Connect
Wearables
Smart scales
Fitness trackers
```

These integrations are NOT required for Dashboard MVP.

AIVO Dashboard must first work correctly using AIVO-native data.

---

# 54. Acceptance Criteria

## Authentication

- [ ] Unauthenticated user cannot access Dashboard.
- [ ] Authenticated user lands on Dashboard after login.
- [ ] User without completed onboarding is redirected to onboarding.

## Summary

- [ ] User can see today's important metrics.
- [ ] Metrics display their units.
- [ ] Goal progress is visible.
- [ ] Missing metrics are handled gracefully.

## Charts

- [ ] Weight/body history can be visualized.
- [ ] Activity history can be visualized.
- [ ] Workout history can be visualized.
- [ ] Nutrition history can be visualized.
- [ ] Charts support configured time ranges.
- [ ] Charts provide accessible text summaries.
- [ ] Charts handle insufficient data.

## Comparison

- [ ] Current data can be compared with previous periods.
- [ ] Goal comparison is supported.
- [ ] Trend direction respects the user's goal.

## AI

- [ ] Dashboard displays an AI Daily Brief.
- [ ] AI insight uses actual user data.
- [ ] AI generation does not block Dashboard.
- [ ] Recommendations link to actionable features.
- [ ] AI avoids medical diagnosis.

## Workout

- [ ] Dashboard displays workout summary.
- [ ] User can start today's workout.
- [ ] Completed workouts update dashboard statistics.
- [ ] Raw pose video is not required for Dashboard analytics.

## Nutrition

- [ ] User can view calories.
- [ ] User can view macro progress.
- [ ] User can navigate to meal logging.
- [ ] Nutrition updates appear in dashboard totals.

## Reliability

- [ ] Individual widgets can fail independently.
- [ ] Loading states are displayed.
- [ ] Empty states are displayed.
- [ ] Insufficient data states are displayed.
- [ ] Retry is available for recoverable errors.

## Responsive

- [ ] Dashboard works on Web.
- [ ] Dashboard works on iOS.
- [ ] Dashboard works on Android.
- [ ] Mobile prioritizes actionable information.
- [ ] Desktop uses available screen space effectively.

---

# 55. Definition of Done

Dashboard is complete when:

1. Authentication correctly routes the user to Dashboard.
2. Dashboard aggregates primary wellness information.
3. Body progress is visualized.
4. Activity data is visualized.
5. Workout data is visualized.
6. Nutrition data is visualized.
7. Goal progress is visible.
8. Historical comparisons work.
9. Time filters work.
10. AI insight uses real user data.
11. Recommended actions navigate to the correct feature.
12. Empty states work.
13. Insufficient-data states work.
14. Widgets fail independently.
15. Web and Mobile provide platform-appropriate layouts.
16. Charts provide accessible textual information.
17. Dashboard does not depend on AI generation to render.
18. Workout analytics do not require uploading raw pose video.

---

# 56. Product Principle

AIVO Dashboard must NOT become:

> A page full of charts.

The Dashboard should become:

> **A personalized interface that converts the user's fitness, nutrition, activity, body, and workout data into understandable progress and the next best action.**

Every section should follow:

```text
DATA
  ↓
VISUALIZATION
  ↓
MEANING
  ↓
RECOMMENDATION
  ↓
ACTION
```

Example:

```text
Workout History
      ↓
4 sessions this week
      ↓
+1 vs previous week
      ↓
Consistency improving
      ↓
Today's upper-body workout is ready
      ↓
[Start Workout]
```

---

# 57. Core Dashboard Principle

The Dashboard is responsible for answering:

```text
WHERE AM I NOW?
        ↓
HOW AM I PROGRESSING?
        ↓
WHAT DOES THE DATA MEAN?
        ↓
WHAT SHOULD I DO NEXT?
```

The most important design relationship is:

```text
                    AIVO
                     │
                     ▼
                 Dashboard
                     │
        ┌────────────┼────────────┐
        │            │            │
        ▼            ▼            ▼
     Workout      Nutrition    Body Data
        │            │            │
        └────────────┼────────────┘
                     │
                     ▼
                 Analytics
                     │
                     ▼
                 AI Insight
                     │
                     ▼
              Recommendation
                     │
                     ▼
                  Action
                     │
         ┌───────────┼────────────┐
         ▼           ▼            ▼
      Workout     Meal Plan    AI Coach
```

The dashboard should always prioritize:

**insight + action over visualization alone.**
