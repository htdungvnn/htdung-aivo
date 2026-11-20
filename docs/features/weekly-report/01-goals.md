> [AIVO Weekly Report](README.md) · Part 1 of 4 · [Next →](02-activity.md)

# 2. Goals

Weekly Report should answer five simple questions:

1. What did I accomplish this week?
2. Am I progressing toward my goal?
3. What improved?
4. What should I improve?
5. What should I focus on next week?

The report MUST NOT be a raw data dump.

Instead of:

Calories average: 2,032 kcal
Workout: 4
Steps: 58,340

AIVO should explain:

"You completed 4 workouts this week and stayed close to
your calorie target on 6 of 7 days.

Your consistency improved compared with last week.

Next week, focus on protein intake because you reached
your protein goal on only 3 days."

---

# 3. Report Schedule

Default:

Every Monday
07:00
User local timezone

Configurable options:

Weekly Report:
[x] Enabled

Send:
Monday

Time:
07:00

Timezone:
Asia/Ho_Chi_Minh

Alternative user preference:

Sunday evening
20:00

The reporting period MUST be calculated using the user's local timezone.

Example:

Monday 00:00
→
Sunday 23:59:59

Do NOT calculate weekly boundaries directly using UTC.

---

# 4. Email Subject

Email subjects should feel personalized and informative.

Examples:

🔥 Your AIVO Weekly Report — 5 workouts completed

📈 You improved your consistency this week

💪 A strong week — your weekly AIVO report

🔥 7-day streak! See your weekly progress

📊 Your week with AIVO

Avoid:

"Weekly Report #123"

or generic system-like subjects.

---

# 5. Email Structure

Recommended email hierarchy:

┌──────────────────────────────────────┐
│ AIVO │
│ │
│ YOUR WEEK IN REVIEW │
│ │
│ Nov 9 – Nov 15 │
├──────────────────────────────────────┤
│ │
│ 🔥 12 DAY STREAK │
│ │
│ GREAT WEEK │
│ │
├──────────────────────────────────────┤
│ │
│ WEEK AT A GLANCE │
│ │
│ 🏋 4 workouts │
│ 🔥 4,820 active kcal │
│ 🚶 61,340 steps │
│ 🥩 124g avg protein │
│ 😴 7h 12m avg sleep │
│ │
├──────────────────────────────────────┤
│ │
│ YOUR PROGRESS │
│ │
│ Weight │
│ │
│ 71.4kg → 70.9kg │
│ ↓ 0.5kg │
│ │
├──────────────────────────────────────┤
│ │
│ WEEKLY MISSIONS │
│ │
│ 31 / 35 complete │
│ │
│ █████████░ 89% │
│ │
├──────────────────────────────────────┤
│ │
│ AI INSIGHT │
│ │
│ Your training consistency improved │
│ this week. │
│ │
│ Protein intake remains the biggest │
│ opportunity for improvement. │
│ │
├──────────────────────────────────────┤
│ │
│ NEXT WEEK FOCUS │
│ │
│ 🎯 Protein ≥ 130g / day │
│ 🏋 Complete 4 workouts │
│ 😴 Sleep ≥ 7h │
│ │
├──────────────────────────────────────┤
│ │
│ [ VIEW FULL REPORT → ] │
│ │
└──────────────────────────────────────┘

---

# 6. Weekly Summary

The top section should contain only important metrics.

Example:

YOUR WEEK

Workouts
4 / 4
100%

Steps
61,340
↑ 8%

Nutrition
6 / 7 days
↑ 1 day

Sleep
7h 12m
↑ 24m

Daily Missions
31 / 35
89%

Streak
🔥 12 days

Avoid displaying too many metrics.

Recommended:

5-7 main metrics maximum.

---

# 7. Workout Summary

Include:

- Workouts completed
- Planned workouts
- Workout duration
- Total training volume
- Most trained muscle groups
- Personal records
- Missed workouts

Example:

## Training

4 / 4 workouts completed

Total Training
3h 42m

Training Volume
18,450 kg

vs Previous Week
↑ 8.4%

Highlight:

🏆 NEW PERSONAL RECORD

Bench Press

Previous:
60kg × 5

This week:
65kg × 5

---

# 8. Nutrition Summary

Include:

- Average calories
- Calorie target
- Average protein
- Protein target
- Days logged
- Days within target
- Macro distribution

Example:

## Nutrition

Average Calories

1,940 kcal

Target:

2,000 kcal

Average Protein

124g

Target:

140g

Nutrition consistency:

6 / 7 days logged

AI interpretation:

"Calories were well controlled this week.

Protein averaged 16g below your target,
so increasing protein is the highest-priority
nutrition improvement for next week."

---

# 9. Daily Missions & Streak

Integrate with:

daily-missions-streak.md

Example:

🔥 STREAK

Current:
12 days

Longest:
24 days

Weekly Missions

31 / 35

89% completed

Perfect Days:

4

Weekly XP:

620 XP

vs last week:

+80 XP

---

# 10. Goal Progress

Weekly report should always connect data back to the user's primary goal.

Example:

GOAL

Lose Weight

Starting:
75 kg

Current:
70.9 kg

Target:
68 kg

Progress:

███████████████░░░

4.1 / 7 kg

Remaining:

2.9 kg

Never show metrics without explaining their relationship to the user's goal.

---

# 11. Body Metrics

If data exists:

- Weight
- Body fat
- Waist measurement
- Muscle mass
- BMI
- Other user-tracked measurements

Example:

Weight

Last Week:
71.4kg

This Week:
70.9kg

Difference:
-0.5kg

For noisy metrics such as body weight, AIVO SHOULD prioritize weekly averages.

Example:

Weekly Average Weight

Last week:
71.6kg

This week:
71.2kg

Trend:
↓ 0.4kg

Avoid drawing conclusions from a single measurement.

---

[AIVO Weekly Report](README.md) · Part 1 of 4 · [Next →](02-activity.md)
