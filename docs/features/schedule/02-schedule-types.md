> [AIVO Schedule Feature](README.md) · Part 2 of 6 · [← Previous](01-goals.md) · [Next →](03-replanning-triggers.md)

# 11. Schedule Types

```text
WORKOUT
MEAL
HYDRATION
SLEEP
RECOVERY
WALK
MISSION
COACH
HABIT
OTHER
```

Future:

```text
MEDITATION
STRETCHING
WEIGH_IN
HEALTH_CHECK
SUPPLEMENT
OUTDOOR_ACTIVITY
```

---

# 12. Schedule Item Model

```text
ScheduleItem

id
userId

type

title
description

date
startTime
endTime
duration

priority
status
source

relatedEntityId

isLocked

metadata

createdAt
updatedAt
```

Status:

```text
PLANNED
IN_PROGRESS
COMPLETED
SKIPPED
MISSED
RESCHEDULED
CANCELLED
```

Source:

```text
AI
USER
SYSTEM
EXTERNAL_CALENDAR
```

Priority:

```text
LOW
NORMAL
HIGH
CRITICAL
```

---

# 13. Relationship With Other Features

Schedule acts as the orchestration layer of AIVO.

```text
                  Schedule
                     │
        ┌────────────┼────────────┐
        │            │            │
     Workout      Nutrition    Mission
        │            │            │
        └────────────┼────────────┘
                     │
                  Tracking
                     │
                  Analytics
                     │
                  AI Coach
                     │
              AI Replanning
                     │
                  Schedule
```

Relationship examples:

```text
WORKOUT
→ workoutPlanId

MEAL
→ mealPlanId

MISSION
→ missionId

COACH
→ coachSessionId
```

---

# 14. Daily Schedule

Daily Schedule should be the primary experience.

```text
Good morning 👋

TODAY
Monday, Nov 16

────────────────────────

08:00
💧 Hydration

Drink 500 ml water

✓ Complete

────────────────────────

12:30
🥗 Lunch

Target
~650 kcal

[View Meal]

────────────────────────

18:30
🏋️ Strength Training

Upper Body
45 minutes

[Start Workout]

────────────────────────

20:00
🍽 Dinner

High Protein
~700 kcal

[View Recommendation]

────────────────────────

22:30
🌙 Wind Down

────────────────────────

23:00
😴 Sleep Target
```

Available actions:

```text
Start
Complete
Skip
Reschedule
Edit
Delete
```

---

# 15. Weekly Schedule

```text
< NOV 16 - NOV 22 >

MON
18:30 Strength Training

TUE
07:00 Morning Walk
22:30 Sleep Preparation

WED
18:30 Upper Body Workout

THU
19:00 Recovery Walk

FRI
18:30 Full Body Workout

SAT
09:00 Cardio
12:00 Meal Preparation

SUN
Recovery Day
Weekly Review
```

Summary:

```text
This Week

Workouts
3 / 4 completed

Recovery
2 sessions

Nutrition
83% on target

Sleep
Average 7h 12m

Daily Missions
🔥 5 day streak
```

---

# 16. AI Planning Reason

Example:

```text
Why 18:30?

I scheduled your workout at 18:30 because:

• Evening is your preferred workout time
• You have a free window between 18:00 and 21:00
• Yesterday was a recovery day
• This keeps you on track for 4 workouts this week
```

Prefer explanations for:

- Workout changes
- Recovery changes
- Schedule conflicts
- Major replanning
- Goal-related changes

---

# 17. Adaptive Scheduling

Example:

```text
18:30

Upper Body Workout

[Skip]
```

Ask:

```text
Why are you skipping today's workout?

○ I'm busy
○ I'm tired
○ I'm sore
○ I don't feel motivated
○ Other
```

New context:

```text
Reason
Tired

Recent Sleep
5h 30m

Tomorrow Availability
19:00 - 21:00
```

AIVO can recommend:

```text
I moved your workout to tomorrow at 19:00.

Today has been changed to recovery.

Weekly workout target remains achievable.

[Accept]

[Edit]

[Keep Original]
```

---

# 18. Missed Activities

```text
PLANNED
   ↓
Time Passed
   ↓
MISSED
```

Missed activities SHOULD NOT always be automatically rescheduled.

AIVO decides:

```text
Reschedule
Replace
Keep
Expire
Remove
```

Example:

```text
You missed today's workout.

A 45-minute window is available tomorrow at 19:00.

Move workout?

[Move]

[Skip]
```

---

# 19. Partial Replanning

Avoid regenerating the entire week for small changes.

```text
Original Schedule
      ↓
Context Changes
      ↓
Identify Affected Items
      ↓
Replan Affected Items
      ↓
Validate
      ↓
Update
```

Do NOT:

```text
One workout skipped
      ↓
Regenerate entire week
```

Prefer:

```text
Workout skipped
      ↓
Find next available workout slot
      ↓
Validate recovery
      ↓
Move affected workout
      ↓
Update weekly target
```

Benefits:

- Lower AI cost
- Better schedule stability
- Less user confusion
- Faster responses

---

[AIVO Schedule Feature](README.md) · Part 2 of 6 · [← Previous](01-goals.md) · [Next →](03-replanning-triggers.md)
