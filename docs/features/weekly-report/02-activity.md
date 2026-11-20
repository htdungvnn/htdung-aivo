> [AIVO Weekly Report](README.md) · Part 2 of 4 · [← Previous](01-goals.md) · [Next →](03-ai-architecture.md)

# 12. Activity

Include activity information when available:

Steps
Active minutes
Walking distance
Active calories

Example:

## Activity

Steps

61,340 total

8,763 / day average

Goal:
8,000 / day

Achievement:

109%

Compared with last week:

↑ 8.3%

---

# 13. Recovery

When recovery data exists:

## Recovery

Average Sleep

7h 12m

Sleep Goal:

7h 30m

Average Recovery Score:

82 / 100

Rest Days:

2

AI Insight:

"Training load increased this week while sleep
remained slightly below your target.

Keep Monday as a lighter recovery day."

Recovery recommendations MUST NOT be presented as medical diagnoses.

---

# 14. Weekly Trend

Compare primarily against:

Previous Week

Example:

THIS WEEK VS LAST WEEK

Workout

4
↑ from 3

Steps

61,340
↑ 8%

Protein

124g
↑ 11g

Sleep

7h12m
↓ 18m

Mission Completion

89%
↑ 12%

Use:

↑ improvement
↓ decline
→ stable

Do NOT treat every increase as positive.

Examples:

Calories ↑

is not necessarily good.

Training load ↑

is not necessarily good.

Weight ↓

is not necessarily good.

Interpret changes based on the user's goal.

---

# 15. AI Weekly Insight

Generate a concise AI summary.

Recommended maximum:

3 insights

Example:

## AIVO Coach

### 💪 Training

You completed all four planned workouts this week,
one more than last week.

Training volume increased by 8%.

### 🥩 Nutrition

Calories stayed close to target, but protein averaged
124g against your 140g target.

Protein consistency should be your main nutrition focus.

### 😴 Recovery

Average sleep dropped by 18 minutes.

Because your training volume increased at the same time,
prioritize sleep before increasing training load again.

---

# 16. Insight Priority

Do NOT send every possible insight.

Rank insights:

P0 — Safety / recovery issue
P1 — Goal progression
P2 — Major improvement/regression
P3 — Consistency
P4 — Interesting observation

Email should display:

Maximum 3 primary insights.

The full report can display more.

---

# 17. Achievement Highlight

Every report should attempt to find at least one meaningful positive highlight.

Examples:

🏆 New PR

🔥 Longest streak this month

💪 Completed every planned workout

🥗 Best nutrition week

🚶 Highest weekly steps

✨ 5 Perfect Days

Example:

🏆 ACHIEVEMENT

This was your most consistent
training week in the last 30 days.

Do NOT fabricate an achievement when none exists.

Fall back to:

"4 workouts completed this week"

instead.

---

# 18. Improvement Area

Select ONE primary improvement area.

Example:

## NEXT OPPORTUNITY

🥩 Protein Consistency

Target:
140g/day

This week:
124g/day

Gap:
16g/day

Suggested action:

Add one high-protein snack per day.

Avoid overwhelming users with 5-10 weaknesses.

---

# 19. Next Week Focus

Generate 2-4 concrete targets.

Example:

NEXT WEEK

🎯 4 workouts

🎯 Protein ≥ 130g on 5 days

🎯 Average sleep ≥ 7h

🎯 Complete Daily Goal ≥ 6 days

These goals become inputs for:

Daily Missions

Flow:

Weekly Report
↓
Next Week Focus
↓
Daily Missions
↓
Daily Actions
↓
Next Weekly Report

---

# 20. Weekly Score

OPTIONAL.

If AIVO implements a Weekly Score:

AIVO SCORE

86 / 100

Example weighting:

Workout Consistency 30%
Nutrition Consistency 25%
Daily Missions 20%
Recovery 15%
Activity 10%

However:

Score MUST be contextualized against the user's own goals.

Do NOT rank users against other users.

Do NOT describe the score as a medical or health score.

Recommended naming:

Consistency Score

rather than:

Health Score

---

# 21. Email CTA

Primary CTA:

VIEW FULL REPORT

Deep link:

AIVO Web:
/reports/weekly/{reportId}

Mobile:
aivo://reports/weekly/{reportId}

Secondary CTA:

PLAN NEXT WEEK

Do NOT put too many CTAs in the email.

---

# 22. In-App Weekly Report

Email contains the summary.

The application contains the complete report.

Screen:

Weekly Report
│
├── Overview
├── Goal Progress
├── Training
├── Nutrition
├── Activity
├── Recovery
├── Daily Missions
├── Achievements
├── AI Insights
└── Next Week Plan

This prevents oversized email content.

---

# 23. Report History

Users can access previous reports.

Example:

Weekly Reports

Nov 9 – Nov 15
🔥 Great Week
86%

Nov 2 – Nov 8
Good Week
78%

Oct 26 – Nov 1
Recovery Week
72%

Support:

- last 4 weeks
- last 3 months
- yearly overview

---

# 24. Missing Data

Weekly Report MUST work even when data is incomplete.

Example:

Nutrition data missing:

"Nutrition tracking was incomplete this week.

Log meals for at least 4 days next week
to unlock better nutrition insights."

Never display:

0 kcal

when the actual state is:

NO_DATA

Distinguish:

ZERO
NO_DATA
NOT_APPLICABLE

---

[AIVO Weekly Report](README.md) · Part 2 of 4 · [← Previous](01-goals.md) · [Next →](03-ai-architecture.md)
