# AIVO Schedule Feature

> Status: Implemented (Phase 1 / MVP)
> Implementation notes: [`docs/features/schedule-implementation.md`](./schedule-implementation.md)

## 1. Overview

The Schedule feature is an AI-powered daily and weekly planner that automatically creates a personalized wellness schedule based on:

- User profile
- Health and fitness goals
- Daily availability
- Workout history
- Nutrition history
- Sleep and recovery data
- User habits
- Daily missions
- User preferences
- Previous schedule behavior

AIVO should not behave like a traditional calendar.

Instead:

```text
User Information
      ↓
Goals
      ↓
Availability
      ↓
Historical Data
      ↓
AI Planning
      ↓
Daily / Weekly Schedule
      ↓
User Activity
      ↓
Tracking
      ↓
Adaptive Replanning
```

The schedule can contain:

- Workout sessions
- Meals
- Hydration reminders
- Sleep targets
- Recovery sessions
- Walking / movement
- Daily missions
- AI Coach sessions
- Wellness reminders

> AIVO decides what the user should do, when they should do it, and continuously adapts the plan based on real behavior.

---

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

# 38. Analytics Integration

Example:

```text
SCHEDULE CONSISTENCY

Weekly Completion
82%

Workout Completion
75%

Nutrition
86%

Sleep
78%

Best Day
Saturday

Most Consistent Time
18:00 - 21:00
```

Possible insight:

```text
You complete more workouts when they're scheduled after 18:00.
```

Schedule analytics should feed future planning.

```text
Schedule Data
      ↓
Analytics
      ↓
Behavior Pattern
      ↓
AI Planner Context
      ↓
Better Schedule
```

---

# 39. Feedback Loop

```text
Plan
  ↓
Execute
  ↓
Track
  ↓
Measure
  ↓
Analyze
  ↓
Learn
  ↓
Replan
```

Expanded:

```text
User Information
      ↓
Goal
      ↓
AI Schedule
      ↓
User Behavior
      ↓
Workout / Nutrition / Sleep Data
      ↓
Analytics
      ↓
AI Insight
      ↓
Preference Learning
      ↓
Adaptive Schedule
```

---

# 40. Daily Planning

At the start of each day:

```text
Load Weekly Plan
      ↓
Load Updated User Context
      ↓
Check Availability
      ↓
Check Recovery
      ↓
Check Missed Activities
      ↓
Check Daily Missions
      ↓
Detect Required Changes
      ↓
Create Daily Plan
```

Do not necessarily regenerate an AI plan every morning.

If nothing materially changed:

```text
Use Existing Plan
```

---

# 41. Weekly Planning

```text
User Goal
      ↓
Expected Weekly Activities
      ↓
Availability
      ↓
Recovery Requirements
      ↓
Workout Distribution
      ↓
Nutrition Targets
      ↓
Sleep Targets
      ↓
Mission Targets
      ↓
AI Optimization
      ↓
Weekly Schedule
```

Example:

```text
Week Goal

4 Workouts

2 Recovery Sessions

7 Sleep Targets

7 Nutrition Targets

7 Daily Mission Sets
```

---

# 42. Main Schedule UI

```text
┌───────────────────────────────────────┐
│ Today                             ⚙️  │
│ Monday, Nov 16                       │
├───────────────────────────────────────┤
│                                       │
│ AIVO AI PLAN                          │
│                                       │
│ You're on track today.                │
│ 4 activities remaining.               │
│                                       │
├───────────────────────────────────────┤
│                                       │
│ 08:00   ✓  Hydration                 │
│              500 ml                   │
│                                       │
│ 12:30   ○  Lunch                     │
│              ~650 kcal                │
│                                       │
│ 18:30   ○  Strength Training         │
│              Upper Body • 45 min      │
│                                       │
│ 20:00   ○  Dinner                    │
│              ~700 kcal                │
│                                       │
│ 22:30   ○  Wind Down                 │
│                                       │
│ 23:00   ○  Sleep                     │
│                                       │
├───────────────────────────────────────┤
│                                       │
│ AI INSIGHT                            │
│                                       │
│ You slept less than your target       │
│ last night.                           │
│                                       │
│ I've kept today's workout moderate.   │
│                                       │
│ [Ask AI Coach]                        │
│                                       │
├───────────────────────────────────────┤
│                                       │
│ Today        Week        Plan         │
│                                       │
└───────────────────────────────────────┘
```

---

# 43. Weekly UI

```text
┌───────────────────────────────────────┐
│            NOV 16 - NOV 22            │
├───────────────────────────────────────┤
│                                       │
│ MON                                   │
│                                       │
│ 18:30   Strength                      │
│ 20:00   Dinner                        │
│ 23:00   Sleep                         │
│                                       │
│ TUE                                   │
│                                       │
│ 07:00   Walk                          │
│ 22:30   Wind Down                     │
│                                       │
│ WED                                   │
│                                       │
│ 18:30   Upper Body                    │
│                                       │
│ THU                                   │
│                                       │
│ 19:00   Recovery Walk                 │
│                                       │
│ FRI                                   │
│                                       │
│ 18:30   Full Body                     │
│                                       │
│ SAT                                   │
│                                       │
│ 09:00   Cardio                        │
│ 12:00   Meal Prep                     │
│                                       │
│ SUN                                   │
│                                       │
│ Recovery Day                          │
│ Weekly Review                         │
│                                       │
└───────────────────────────────────────┘
```

---

# 44. Empty State

```text
Let's build your schedule.

AIVO needs a few things first:

✓ Your goal
✓ Your fitness level
○ Your availability
○ Preferred workout time
○ Sleep schedule

[Continue Setup]
```

AI should not generate highly personalized schedules when critical context is missing.

---

# 45. Schedule Generation State

```text
Building your plan...

Analyzing:

✓ Your goals
✓ Weekly availability
✓ Workout preferences
✓ Recovery requirements
✓ Nutrition targets

Creating your optimal week...
```

Complete:

```text
Your week is ready 🎯

4 workouts

2 recovery sessions

7 nutrition targets

7 sleep targets

[View Plan]
```

---

# 46. User Override Principle

```text
AI Recommendation
      ↓
User Accepts
      │
      ├── OR
      │
User Modifies
      │
      ├── OR
      │
User Rejects
      ↓
System Learns
```

Example:

```text
AI repeatedly schedules:

18:00

User repeatedly changes to:

20:00
```

AIVO can suggest:

```text
You often move your workout to around 20:00.

Would you like me to use 20:00 as your preferred workout time?

[Yes]

[No]
```

---

# 47. MVP Scope

## MVP

Implement:

- Daily schedule
- Weekly schedule
- User availability
- User preferences
- AI schedule generation
- Workout scheduling
- Meal scheduling
- Sleep scheduling
- Recovery scheduling
- Daily Mission integration
- Manual schedule editing
- Complete
- Skip
- Reschedule
- Missed activity handling
- Locked activities
- Conflict detection
- Partial AI replanning
- Notifications
- Schedule tracking

---

# 48. Phase 2

Add:

- Google Calendar integration
- Microsoft Outlook integration
- Wearable integration
- Recovery-aware planning
- Rich behavior learning
- Calendar availability detection
- Weather-aware outdoor activities
- Advanced nutrition scheduling
- Smarter AI Coach schedule actions

---

# 49. Phase 3

Add:

- Predictive planning
- Long-term goal optimization
- Automatic habit optimization
- Dynamic recovery modeling
- Adaptive workout intensity
- Personalized schedule scoring
- Context-aware recommendations

Long-term goal:

> AIVO becomes a personal AI wellness planner.

---

# 50. Core Product Principle

AIVO Schedule should not just answer:

```text
What should I do?
```

It should answer:

```text
WHAT should I do?

WHEN should I do it?

WHY is this appropriate?

HOW does it support my goal?

WHAT happens if my day changes?
```

The final AIVO experience:

```text
                    USER
                      │
                      ▼
                User Profile
                      │
                      ▼
                    Goals
                      │
                      ▼
                 AI Planner
                      │
                      ▼
                  Schedule
                      │
          ┌───────────┼───────────┐
          │           │           │
          ▼           ▼           ▼
       Workout     Nutrition    Missions
          │           │           │
          └───────────┼───────────┘
                      │
                      ▼
                   Tracking
                      │
                      ▼
                  Analytics
                      │
                      ▼
                   AI Coach
                      │
                      ▼
             Adaptive Replanning
                      │
                      └──────────────► Schedule
```

---

# 51. Final Vision

Schedule should become the central orchestration layer of AIVO.

Instead of isolated features:

```text
Workout

Nutrition

Coach

Mission

Sleep

Analytics
```

AIVO connects them through:

```text
                   AI SCHEDULE
                        │
        ┌───────────────┼───────────────┐
        │               │               │
     Workout         Nutrition        Sleep
        │               │               │
        ├───────────────┼───────────────┤
        │               │               │
    Recovery         Missions        Habits
        │               │               │
        └───────────────┼───────────────┘
                        │
                     Tracking
                        │
                     Analysis
                        │
                     AI Coach
                        │
                        ▼
                   AI Schedule
```

Core loop:

```text
PLAN
  ↓
DO
  ↓
TRACK
  ↓
ANALYZE
  ↓
LEARN
  ↓
ADAPT
  ↓
PLAN AGAIN
```

AIVO should continuously create a schedule that fits the user's actual life instead of forcing the user to fit a static plan.
