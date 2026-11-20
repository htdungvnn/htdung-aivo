> [AIVO Dashboard Feature](README.md) · Part 3 of 5 · [← Previous](02-workout-duration.md) · [Next →](04-desktop-dashboard.md)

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

[AIVO Dashboard Feature](README.md) · Part 3 of 5 · [← Previous](02-workout-duration.md) · [Next →](04-desktop-dashboard.md)
