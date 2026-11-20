> [AIVO Dashboard Feature](README.md) · Part 2 of 5 · [← Previous](01-overview.md) · [Next →](03-trend-detection.md)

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

[AIVO Dashboard Feature](README.md) · Part 2 of 5 · [← Previous](01-overview.md) · [Next →](03-trend-detection.md)
