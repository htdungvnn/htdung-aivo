# AIVO Weekly Report

> Status: Implemented (Phase 1 / MVP)
> Implementation notes: [`docs/features/weekly-report-implementation.md`](./weekly-report-implementation.md)

## 1. Overview

AIVO Weekly Report automatically generates a personalized weekly health and fitness summary for each user.

The report combines:

- Workout activity
- Nutrition
- Daily Missions
- Streak
- Body metrics
- Recovery
- Sleep
- Steps / activity
- Goals
- AI analysis
- Previous-week trends

The report is delivered through:

1. Email
2. In-app Weekly Report

Core loop:

User Activity
↓
Weekly Data Aggregation
↓
Analysis Engine
↓
AI Insight
↓
Weekly Report
↓
Email + In-App
↓
Next Week Recommendations

---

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

# 25. AI Architecture

Pipeline:

Weekly Scheduler
↓
WeeklyReport Job
↓
Data Aggregator
↓
Deterministic Metrics Engine
↓
Trend Analyzer
↓
Insight Candidates
↓
AI Insight Generator
↓
Report Renderer
↓
Email Service
↓
User

Important:

LLM SHOULD NOT calculate primary metrics.

Use deterministic code for:

- averages
- percentages
- streak counts
- differences
- goal progress
- training volume
- trends

AI should receive calculated structured data and generate:

- explanations
- summaries
- recommendations
- personalized wording

---

# 26. AI Input

Example:

{
"period": {
"start": "2026-11-09",
"end": "2026-11-15"
},

"goal": {
"type": "WEIGHT_LOSS",
"targetWeightKg": 68
},

"workout": {
"planned": 4,
"completed": 4,
"previousWeekCompleted": 3
},

"nutrition": {
"avgCalories": 1940,
"targetCalories": 2000,
"avgProtein": 124,
"targetProtein": 140,
"loggedDays": 6
},

"activity": {
"steps": 61340,
"previousWeekSteps": 56648
},

"sleep": {
"averageMinutes": 432,
"previousWeekAverageMinutes": 450
},

"missions": {
"completed": 31,
"total": 35
},

"streak": {
"current": 12,
"longest": 24
}
}

---

# 27. AI Output

AI SHOULD return structured output:

{
"headline": "Your consistency improved this week",

"summary": "...",

"insights": [
{
"type": "TRAINING",
"priority": 1,
"title": "Training consistency improved",
"message": "..."
}
],

"highlight": {
"type": "WORKOUT",
"message": "..."
},

"improvement": {
"type": "NUTRITION",
"message": "..."
},

"nextWeekFocus": [
{
"type": "PROTEIN",
"target": 130,
"unit": "g"
}
]
}

Then backend validates the AI response before rendering.

---

# 28. AI Safety Rules

AI MUST NOT:

- diagnose disease
- claim medical certainty
- invent missing health data
- recommend extreme calorie restriction
- recommend unsafe training loads
- infer health conditions from incomplete metrics

AI SHOULD say:

"Your recent data suggests..."

"Consider..."

Instead of:

"You have..."

"You definitely need..."

---

# 29. Email Delivery

Weekly Report generation and email delivery MUST be separate jobs.

Example:

WeeklyReportGenerated
↓
EmailQueue
↓
EmailWorker
↓
Email Provider

Reason:

Report generation should not fail because email delivery temporarily fails.

Support:

- retry
- exponential backoff
- idempotency
- delivery status
- unsubscribe
- bounce handling

---

# 30. Email Preferences

Settings:

Weekly Report

[x] Email me my weekly report

Delivery Day:

Monday

Delivery Time:

07:00

Include:

[x] Workout

[x] Nutrition

[x] Recovery

[x] Goal Progress

Users MUST be able to unsubscribe from weekly report emails without disabling important account/security emails.

---

# 31. Weekly Report Data Model

WeeklyReport

- id
- userId
- periodStart
- periodEnd
- timezone

- status

- workoutSummary
- nutritionSummary
- activitySummary
- recoverySummary
- missionSummary
- goalSummary

- metrics
- trends

- headline
- aiSummary
- insights
- highlight
- improvementArea
- nextWeekFocus

- generatedAt
- aiGeneratedAt

- emailStatus
- emailedAt

- createdAt
- updatedAt

Status:

PENDING
GENERATING
GENERATED
FAILED

EmailStatus:

NOT_SCHEDULED
QUEUED
SENDING
SENT
FAILED
BOUNCED

---

# 32. Idempotency

Only ONE report should exist per:

userId +
periodStart +
periodEnd

Recommended unique constraint:

UNIQUE (
user_id,
period_start,
period_end
)

Email delivery should also use an idempotency key:

weekly-report:{userId}:{periodStart}

This prevents duplicate weekly emails.

---

# 33. Scheduler

DO NOT run exactly one job per user.

Recommended flow:

Scheduled Trigger
↓
Find users whose local report time is due
↓
Queue report generation
↓
Process asynchronously

Example:

Cron Trigger

every 15 minutes

Worker checks:

localDay == configuredDay
AND
localTime >= configuredTime
AND
reportNotGenerated

This supports multiple timezones.

---

# 34. Email Rendering

Use responsive HTML email.

Requirements:

- Mobile first
- Max content width ~600px
- Works without JavaScript
- Images optional
- Important information remains visible without images
- Dark-mode tolerant
- Accessible contrast
- Plain-text fallback

Keep complex interactive charts inside AIVO.

Email charts should be simple:

sparklines
progress bars
small trend indicators

Full interactive visualization belongs in:

AIVO Dashboard / Weekly Report screen.

---

# 35. Privacy

Weekly emails can contain personal wellness information.

Settings SHOULD support:

Email detail level:

FULL
SUMMARY
MINIMAL

FULL:

Weight
Calories
Nutrition
Workout
Recovery

SUMMARY:

Progress percentages
Activity
Achievements

MINIMAL:

"Your weekly AIVO report is ready"

[View Report]

Default SHOULD avoid exposing unnecessary sensitive details on lock-screen email previews.

---

# 36. Notifications

When report is generated:

Push:

📊 Your weekly report is ready

You completed 89% of your missions
and maintained a 12-day streak.

Tap:

→ Weekly Report

Email and push notification preferences must be independent.

---

# 37. Empty Week

If activity is extremely low:

Do NOT send:

"YOU FAILED THIS WEEK"

Use:

YOUR WEEK WITH AIVO

"We didn't get enough activity data
to build your normal weekly analysis.

Start with one small goal this week."

CTA:

START THIS WEEK

Streak, missed workouts and other metrics should remain factual without using shame-based language.

---

# 38. First Weekly Report

If there is no previous report:

Do NOT display fake comparisons.

Show:

FIRST WEEK WITH AIVO

Instead of:

↑ 0%

Trend state:

NO_BASELINE

Comparison becomes available after the second report.

---

# 39. MVP

## Phase 1

- Weekly aggregation
- Workout summary
- Nutrition summary
- Daily Mission summary
- Streak
- Goal progress
- Previous-week comparison
- Basic AI summary
- Responsive email
- Email preferences
- Report history

## Phase 2

- Recovery
- Health data
- Achievements
- Next Week Focus
- Automatic creation of new missions
- Push notification

## Phase 3

- Long-term trends
- Monthly report
- Quarterly report
- AI adaptive planning
- Advanced report personalization

---

# 40. Acceptance Criteria

Weekly Report is considered successful when:

1. Only one weekly report is generated per period.
2. Week boundaries follow user's timezone.
3. Missing data is not treated as zero.
4. Metrics are calculated deterministically.
5. AI does not invent metrics.
6. Previous-week comparison uses equivalent periods.
7. Email supports mobile and desktop.
8. User can disable Weekly Report emails.
9. Failure sending email does not lose the report.
10. Email retry cannot generate duplicate reports.
11. User can open the full report inside AIVO.
12. Next Week Focus can feed Daily Missions.

---

# 41. AIVO Feedback Loop

                    USER ACTIVITY
                          │
          ┌───────────────┼───────────────┐
          ↓               ↓               ↓
       WORKOUT         NUTRITION       RECOVERY
          │               │               │
          └───────────────┼───────────────┘
                          ↓
                   DAILY MISSIONS
                          ↓
                       STREAK
                          ↓
                    ANALYSIS ENGINE
                          ↓
                  ┌─────────────────┐
                  │  WEEKLY REPORT  │
                  └────────┬────────┘
                           ↓
                     AI INSIGHTS
                           ↓
                   NEXT WEEK FOCUS
                           ↓
                     AI PLAN UPDATE
                           ↓
                    DAILY MISSIONS
                           ↓
                         ...
