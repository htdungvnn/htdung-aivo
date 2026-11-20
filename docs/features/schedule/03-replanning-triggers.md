> [AIVO Schedule Feature](README.md) · Part 3 of 6 · [← Previous](02-schedule-types.md) · [Next →](04-conflict-detection.md)

# 20. Replanning Triggers

Potential triggers:

```text
New Day

Workout Completed

Workout Skipped

Workout Missed

Availability Changed

Goal Changed

Nutrition Changed

Sleep Data Updated

Recovery Status Changed

User Request

Calendar Conflict

Injury Added
```

Not every trigger requires an AI call.

---

# 21. Recovery-Aware Planning

Recovery information may include:

```text
Sleep Duration

Workout Load

Recent Training

User Fatigue Feedback

Muscle Soreness

Rest Days

Future Wearable Data
```

Normal:

```text
Sleep
7h 45m

Recovery
Good

→ 45 min Strength Workout
```

Poor recovery:

```text
Sleep
4h 50m

Yesterday
Hard Workout

User
Feeling tired

→ Recovery recommendation
```

Possible revised schedule:

```text
Original

18:30
45 min Strength Training

Updated

18:30
20 min Mobility
+
Walking
```

UI:

```text
AIVO adjusted today's plan.

Your recovery appears lower than usual.

Original

45 min Strength

Recommended

20 min Mobility

[Accept]

[Keep Original]
```

AIVO must not present wellness recommendations as medical diagnoses.

---

# 22. Nutrition Integration

Example:

```text
18:30
Workout

20:00
Dinner
```

Nutrition receives:

```text
Workout Type

Workout Intensity

Calories Remaining

Macro Targets

User Budget

Available Cooking Time

Food Preferences
```

Possible output:

```text
20:00

Post-Workout Dinner

Chicken Rice Bowl

~680 kcal

Protein
45g

Estimated Cost
80,000 VND

Preparation
20 min
```

---

# 23. Workout Integration

Selecting:

```text
18:30

Upper Body Strength
```

opens:

```text
Workout Session

Duration
45 min

Exercises

Push Up
3 × 12

Shoulder Press
3 × 10

Row
3 × 12

[Start Workout]
```

Starting:

```text
PLANNED
   ↓
IN_PROGRESS
```

Completing:

```text
IN_PROGRESS
   ↓
COMPLETED
```

Then update:

```text
Schedule
Workout History
Daily Missions
Analytics
Dashboard
AI Coach Context
```

---

# 24. Daily Mission Integration

Schedule answers:

> When should I do it?

Mission answers:

> What should I complete today?

Example:

```text
TODAY'S MISSIONS

✓ Drink 2L Water

○ Complete Workout

○ Stay Within Nutrition Target

○ Reach Step Goal

○ Sleep Before 23:00
```

Mission progress can update automatically:

```text
Workout Completed
      ↓
Mission
"Complete Today's Workout"
      ↓
COMPLETED
```

---

# 25. AI Coach Integration

AI Coach should understand the schedule.

User:

```text
I can't workout tonight.
```

AI Coach:

```text
You have another available window tomorrow from 19:00 to 20:30.

I can move today's workout to tomorrow at 19:00.

[Reschedule]
```

User:

```text
I'm tired today.
```

AIVO considers:

```text
Sleep
+
Workout History
+
Today's Plan
+
Recovery
+
Weekly Goals
      ↓
Recommendation
```

---

# 26. Natural Language Scheduling

Users should eventually be able to manage schedules through AI Coach.

Examples:

```text
Move my workout to tomorrow.
```

```text
I only have 20 minutes today.
```

```text
Make Saturday my recovery day.
```

```text
I cannot exercise this Wednesday.
```

```text
Can I workout in the morning instead?
```

Flow:

```text
Natural Language
      ↓
AI Intent Detection
      ↓
Schedule Operation
      ↓
Constraint Validation
      ↓
Preview
      ↓
User Confirmation
      ↓
Update Schedule
```

---

# 27. Manual Scheduling

Users can:

```text
Add
Edit
Delete
Move
Complete
Skip
Lock
Unlock
```

Example:

```text
Workout

18:30
  ↓
19:30

[Save]
```

Manual user decisions receive higher priority than AI preferences.

---

# 28. Locked Schedule

Example:

```text
19:00

Gym

🔒 Fixed
```

AI cannot automatically move locked events.

Priority:

```text
Medical / Safety Constraint
      ↓
Locked User Event
      ↓
User-Created Event
      ↓
External Calendar Event
      ↓
AI Scheduled Activity
      ↓
Optional Recommendation
```

---

[AIVO Schedule Feature](README.md) · Part 3 of 6 · [← Previous](02-schedule-types.md) · [Next →](04-conflict-detection.md)
