> [AIVO Schedule Feature](README.md) · Part 4 of 6 · [← Previous](03-replanning-triggers.md) · [Next →](05-analytics-integration.md)

# 29. Conflict Detection

Example:

```text
Workout

18:30 - 19:30

Meeting

19:00 - 20:00
```

AIVO detects:

```text
Schedule Conflict

Your workout overlaps another activity.

Recommended time:

17:45 - 18:30

[Move Workout]

[Keep Both]
```

---

# 30. Calendar Integration

Future integrations:

```text
Google Calendar

Microsoft Outlook

Apple Calendar
```

AIVO primarily needs:

```text
startTime

endTime

busyStatus
```

Example:

```text
09:00 - 10:00
BUSY

12:00 - 13:00
BUSY

15:00 - 16:30
BUSY
```

Available:

```text
07:00 - 08:00

10:00 - 12:00

13:00 - 15:00

18:00 - 21:00
```

Privacy principle:

> AIVO SHOULD NOT require meeting content simply to generate wellness schedules.

---

# 31. Notifications

Workout:

```text
🏋️ Workout in 30 minutes

Upper Body
18:30
45 min

[Start]

[Reschedule]
```

Meal:

```text
🍽 Dinner Time

Target
650 - 750 kcal

[View Meals]
```

Sleep:

```text
🌙 Time to wind down

Your sleep target starts in 30 minutes.
```

Settings:

```text
Workout Reminders

Meal Reminders

Hydration

Sleep

Daily Missions

AI Adjustments

Recovery Recommendations
```

---

# 32. Schedule Learning

Initial preference:

```text
Workout Preference

Morning
```

Observed behavior:

```text
Morning

Planned
12

Completed
3
```

```text
Evening

Planned
8

Completed
7
```

AIVO calculates:

```text
Morning Completion Rate
25%

Evening Completion Rate
87.5%
```

Then suggests:

```text
You seem more consistent with evening workouts.

Change your preferred workout time to evening?

[Yes]

[No]
```

AIVO SHOULD NOT silently modify important preferences.

---

# 33. AI Cost Optimization

Do NOT call AI for every schedule operation.

Use deterministic logic for:

```text
Simple Rescheduling

Conflict Detection

Recurring Activities

Reminder Generation

Status Changes

Time Validation

Locked Event Validation

Simple Available-Slot Search
```

Use AI for:

```text
Initial Plan Generation

Complex Replanning

Goal-Aware Prioritization

Behavior-Based Recommendations

Recovery-Based Planning

Multi-Constraint Optimization

Natural Language Planning
```

Decision flow:

```text
User Context
      ↓
Rule Engine
      ↓
Can deterministic logic solve it?
      │
      ├── YES
      │     ↓
      │ Schedule Engine
      │
      └── NO
            ↓
      Build Compact AI Context
            ↓
        AI Planner
            ↓
      Structured Output
            ↓
         Validation
            ↓
       Schedule Engine
```

---

# 34. AI Output Requirements

AI must produce structured output.

Do NOT rely on free-form AI text for schedule creation.

Example:

```json
{
  "planVersion": 1,
  "date": "2026-11-16",
  "summary": "Moderate training day",
  "items": [
    {
      "type": "WORKOUT",
      "startTime": "18:30",
      "durationMinutes": 45,
      "priority": "HIGH",
      "reason": "Preferred evening training window"
    }
  ]
}
```

Backend validates the result before persistence.

---

# 35. Validation Pipeline

```text
AI Generated Plan
      ↓
Schema Validation
      ↓
User Availability Validation
      ↓
Time Conflict Validation
      ↓
Health Constraint Validation
      ↓
Workout Recovery Validation
      ↓
Nutrition Constraint Validation
      ↓
Locked Event Validation
      ↓
Duplicate Validation
      ↓
Final Schedule
```

If validation fails:

```text
Invalid Items
      ↓
Can Rule Engine Fix?
      │
      ├── YES
      │     ↓
      │ Deterministic Correction
      │
      └── NO
            ↓
        AI Replanning
            ↓
       Validate Again
```

AI retry loops should be limited.

---

# 36. Safety Rules

AI MUST NOT override:

- Medical restrictions
- User injuries
- Food allergies
- Explicit user availability
- Locked events
- Safety constraints
- User-defined rest periods

Priority:

```text
Safety
  ↓
Medical Restrictions
  ↓
User Constraints
  ↓
User Preferences
  ↓
Goals
  ↓
AI Optimization
```

Example:

```text
Goal

Run 5 km

Restriction

Knee Injury
```

AIVO must not prioritize the running goal over the restriction.

---

# 37. Behavior Tracking

Track:

```text
Planned Time

Actual Start Time

Actual Completion Time

Completed

Skipped

Missed

Rescheduled

Skip Reason

Reschedule Count
```

This enables analysis such as:

```text
Best Workout Time

Workout Completion Rate

Most Skipped Day

Average Schedule Delay

Meal Consistency

Sleep Consistency

Habit Consistency
```

---

[AIVO Schedule Feature](README.md) · Part 4 of 6 · [← Previous](03-replanning-triggers.md) · [Next →](05-analytics-integration.md)
