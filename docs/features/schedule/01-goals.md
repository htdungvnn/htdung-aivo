> [AIVO Schedule Feature](README.md) · Part 1 of 6 · [Next →](02-schedule-types.md)

# 2. Goals

The Schedule feature should:

- Automatically generate personalized schedules
- Reduce manual planning
- Help users achieve fitness and wellness goals
- Coordinate workout, nutrition, sleep, and recovery
- Adapt to user availability
- Adapt to completed, skipped, and missed activities
- Avoid unrealistic or overloaded schedules
- Prioritize consistency over perfection
- Integrate with other AIVO features
- Explain important AI planning decisions

The user should feel:

> "AIVO already knows what I should do today."

---

# 3. Schedule Architecture

```text
User
 ↓
Profile
 ↓
Goals
 ↓
Availability
 ↓
Health / Activity Context
 ↓
Planning Context Builder
 ↓
Rule & Constraint Engine
 ↓
AI Planner
 ↓
Validation Engine
 ↓
Schedule
 ↓
Tracking
 ↓
AI Replanning
```

Recommended architecture:

```text
Profile Service
      +
Workout Service
      +
Nutrition Service
      +
Mission Service
      +
Analytics Service
      +
Availability
      +
Sleep / Recovery Data
      ↓
Planning Context
      ↓
Rule Engine
      ↓
AI Planner
      ↓
Validation Engine
      ↓
Schedule Service
      ↓
Notifications / Coach / Dashboard
```

---

# 4. User Data Used for Planning

## 4.1 User Profile

Possible inputs:

- Age
- Gender
- Height
- Weight
- Fitness level
- Activity level
- Occupation
- Lifestyle
- Injuries
- Health restrictions
- Dietary restrictions
- Preferred workout types

Example:

```json
{
  "age": 28,
  "height": 175,
  "weight": 78,
  "activityLevel": "MODERATE",
  "fitnessLevel": "INTERMEDIATE",
  "lifestyle": "OFFICE_WORKER"
}
```

---

# 5. User Goals

Supported examples:

- Lose weight
- Gain muscle
- Maintain weight
- Improve strength
- Improve cardiovascular fitness
- Improve flexibility
- Improve sleep
- Reduce stress
- Improve general wellness
- Build healthy habits

Example:

```text
Primary Goal
Lose Weight

Current Weight
78 kg

Target Weight
70 kg

Target Period
12 weeks

Workout Target
4 sessions / week

Sleep Target
7.5 hours / night
```

Multiple goals can exist:

```text
Primary

Lose Weight

Secondary

Improve Sleep
Build Exercise Habit
```

The primary goal receives higher scheduling priority.

---

# 6. User Availability

Example:

```text
Wake Up
07:00

Work
09:00 - 18:00

Workout Availability
18:00 - 21:00

Preferred Workout
19:00

Sleep Target
23:00
```

Availability may vary by day:

```text
Monday
18:00 - 21:00

Tuesday
18:30 - 21:00

Wednesday
18:00 - 21:00

Thursday
Unavailable

Friday
18:00 - 22:00

Saturday
08:00 - 12:00

Sunday
Recovery Day
```

AI should only schedule activities inside valid availability unless the activity is a flexible reminder.

---

# 7. User Preferences

Possible preferences:

```text
Preferred Workout Time

Morning
Afternoon
Evening
No Preference
```

Other preferences:

- Workout duration
- Workout frequency
- Preferred training days
- Rest days
- Meal times
- Sleep time
- Wake-up time
- Reminder frequency
- Workout types
- Recovery preferences

Example:

```json
{
  "preferredWorkoutTime": "EVENING",
  "preferredWorkoutDuration": 45,
  "workoutsPerWeek": 4,
  "preferredRestDay": "SUNDAY"
}
```

---

# 8. Planning Context

Before calling AI, the backend creates a normalized planning context.

```text
User Profile
+
Goals
+
Availability
+
Preferences
+
Workout History
+
Nutrition History
+
Sleep Data
+
Recovery Status
+
Daily Missions
+
Previous Schedule
+
Recent Behavior
      ↓
Planning Context
```

Example:

```json
{
  "user": {
    "fitnessLevel": "INTERMEDIATE"
  },
  "goal": {
    "type": "LOSE_WEIGHT",
    "targetWeight": 70
  },
  "availability": {
    "monday": [
      {
        "start": "18:00",
        "end": "21:00"
      }
    ]
  },
  "preferences": {
    "workoutTime": "EVENING",
    "workoutsPerWeek": 4,
    "workoutDuration": 45
  },
  "recentActivity": {
    "completedWorkouts": 3,
    "missedWorkouts": 1
  },
  "recovery": {
    "sleepHours": 6.2
  }
}
```

---

# 9. AI Planning Strategy

AIVO SHOULD NOT allow AI to freely generate the entire schedule without constraints.

Use a hybrid system:

```text
Deterministic Rules
+
User Constraints
+
User Data
+
AI Personalization
      ↓
Final Schedule
```

## 9.1 Rule Engine

Handles:

- Availability
- Existing schedule conflicts
- Maximum activity duration
- Workout recovery
- Locked events
- Medical restrictions
- Injury restrictions
- Meal constraints
- Sleep targets
- Duplicate activities
- Minimum recovery periods

## 9.2 AI Planner

Handles:

- Activity prioritization
- Best timing
- Personalized scheduling
- Complex replanning
- Goal-aware recommendations
- Understanding user behavior
- Schedule explanations

---

# 10. AI Schedule Generation

```text
Planning Context
      ↓
Goal Analysis
      ↓
Availability Analysis
      ↓
Recovery Analysis
      ↓
Required Activities
      ↓
Priority Calculation
      ↓
Time Slot Selection
      ↓
AI Personalization
      ↓
Constraint Validation
      ↓
Schedule
```

Example output:

```json
{
  "date": "2026-11-16",
  "items": [
    {
      "type": "HYDRATION",
      "startTime": "08:00",
      "duration": 5
    },
    {
      "type": "MEAL",
      "startTime": "12:30",
      "duration": 30
    },
    {
      "type": "WORKOUT",
      "startTime": "18:30",
      "duration": 45,
      "reason": "Preferred evening workout window"
    },
    {
      "type": "MEAL",
      "startTime": "20:00",
      "duration": 30,
      "reason": "Post-workout meal"
    },
    {
      "type": "SLEEP",
      "startTime": "23:00",
      "reason": "Recovery target"
    }
  ]
}
```

All AI output MUST be validated before saving.

---

[AIVO Schedule Feature](README.md) · Part 1 of 6 · [Next →](02-schedule-types.md)
