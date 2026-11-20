> [AIVO Dashboard Feature](README.md) · Part 4 of 5 · [← Previous](03-trend-detection.md) · [Next →](05-mvp-scope.md)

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

[AIVO Dashboard Feature](README.md) · Part 4 of 5 · [← Previous](03-trend-detection.md) · [Next →](05-mvp-scope.md)
