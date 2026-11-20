> [AIVO Weekly Report](README.md) · Part 3 of 4 · [← Previous](02-activity.md) · [Next →](04-notifications.md)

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

[AIVO Weekly Report](README.md) · Part 3 of 4 · [← Previous](02-activity.md) · [Next →](04-notifications.md)
