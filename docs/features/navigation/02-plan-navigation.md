> [AIVO Navigation & Information Architecture](README.md) · Part 2 of 4 · [← Previous](01-navigation-philosophy.md) · [Next →](03-feature-mapping.md)

# 6. Plan Navigation

Plan answers:

> **What should I do?**

```text
PLAN
│
├── Today
│
├── Calendar
│
├── Workout
│   ├── Workout Plan
│   ├── Exercise
│   ├── Active Workout
│   └── History
│
├── Nutrition
│   ├── Today
│   ├── Meals
│   ├── Capture Food
│   ├── Calories
│   ├── Macros
│   └── History
│
├── Daily Missions
│
└── Weekly Plan
```

Recommended Plan UI:

```text
PLAN

[ Today ] [ Workout ] [ Nutrition ]

Thursday, Nov 14

────────────────────

Workout

Push Day

45 min
6 exercises

[ VIEW WORKOUT ]

────────────────────

Nutrition

2,100 kcal

Protein
140g

Carbs
220g

Fat
65g

[ VIEW MEAL PLAN ]

────────────────────

Daily Missions

4 / 5 completed

[ VIEW MISSIONS ]
```

---

# 7. Coach Navigation

Coach answers:

> **What should I do and why?**

```text
COACH
│
├── Chat
├── Conversation History
├── Recommendations
├── Workout Guidance
├── Nutrition Guidance
├── Recovery Guidance
└── Goal Guidance
```

Recommended UI:

```text
AIVO Coach

        [ AIVO ]

How can I help today?

┌─────────────────────────────┐
│ Ask AIVO...                 │
└─────────────────────────────┘

Suggestions

[ What should I train today? ]

[ What should I eat tonight? ]

[ How is my progress? ]

[ Should I take a rest day? ]

────────────────────

Today's Insight

Your sleep was slightly lower
than your recent average.

Consider keeping today's workout
at moderate intensity.
```

Coach SHOULD have access to relevant context from:

```text
Profile
Goals
Workout
Nutrition
Daily Missions
Streak
Analysis
Recovery
History
```

---

# 8. Progress Navigation

Progress answers:

> **Am I getting better?**

```text
PROGRESS
│
├── Overview
│
├── Goals
│
├── Analysis
│   ├── Workout
│   ├── Nutrition
│   ├── Activity
│   ├── Body
│   ├── Sleep
│   └── Recovery
│
├── Streak
│
├── Achievements
│
├── Personal Records
│
├── Weekly Reports
│
└── Trends
```

Recommended UI:

```text
PROGRESS

[ 7D ] [ 30D ] [ 3M ] [ Custom ]

Goal Progress

72.4 kg
   ↓
69.8 kg
   ↓
68 kg Goal

████████████████░░░░
64%

────────────────────

Workout

14 sessions

↑ 16%

────────────────────

Nutrition

86% adherence

↑ 7%

────────────────────

Steps

8,420/day

↑ 12%

────────────────────

Sleep

7h 14m

↓ 8m

────────────────────

Daily Missions

89%

↑ 5%

────────────────────

🔥 Streak

18 days

────────────────────

🏆 Personal Records

3 new records

────────────────────

📊 Weekly Report

[ VIEW LATEST REPORT ]
```

---

# 9. Profile Navigation

Profile answers:

> **How is AIVO configured for me?**

```text
PROFILE
│
├── Personal Information
├── Body Information
├── Fitness Profile
├── Goals
├── Preferences
│   ├── Workout
│   ├── Nutrition
│   ├── AI Coach
│   └── Units
│
├── Integrations
│   ├── Apple Health
│   ├── Health Connect
│   └── Connected Devices
│
├── Notifications
├── Appearance
├── Language
├── Email Preferences
├── Privacy & Data
├── Help & Support
└── Sign Out
```

Recommended UI:

```text
PROFILE

        Avatar

       User Name

  Better Every Day.

────────────────────

Personal Information

My Goals

Preferences

Integrations

────────────────────

Notifications

Appearance

Language

Weekly Report

────────────────────

Privacy & Data

Help & Support

────────────────────

Sign Out
```

---

# 10. Desktop Web Navigation

Desktop SHOULD use a sidebar.

```text
┌────────────────────────────────────────────────────┐
│                                                    │
│ AIVO      │                                        │
│           │                                        │
│ ● Home    │                                        │
│ ◉ Plan    │                                        │
│ ✦ Coach   │              CONTENT                   │
│ ↗ Progress│                                        │
│           │                                        │
│───────────│                                        │
│           │                                        │
│ ○ Profile │                                        │
│           │                                        │
└────────────────────────────────────────────────────┘
```

Responsive navigation:

```text
Mobile
< 768px
→ Bottom Navigation

Tablet
768px - 1024px
→ Navigation Rail

Desktop
> 1024px
→ Sidebar
```

Information architecture MUST remain equivalent across platforms.

---

# 11. Route Tree

```text
/

├── /auth
│   ├── /login
│   ├── /otp
│   ├── /verify
│   └── /callback
│
├── /onboarding
│   ├── /welcome
│   ├── /goal
│   ├── /body
│   ├── /activity
│   ├── /fitness
│   ├── /workout
│   ├── /nutrition
│   ├── /schedule
│   └── /complete
│
├── /home
│
├── /plan
│   ├── /today
│   ├── /workout
│   │   ├── /:workoutId
│   │   ├── /:workoutId/start
│   │   └── /session/:sessionId
│   │
│   ├── /nutrition
│   │   ├── /today
│   │   ├── /meals
│   │   ├── /log
│   │   └── /capture
│   │
│   ├── /missions
│   └── /week
│
├── /coach
│   ├── /
│   ├── /chat/:conversationId
│   └── /history
│
├── /progress
│   ├── /
│   ├── /analysis
│   │   ├── /workout
│   │   ├── /nutrition
│   │   ├── /activity
│   │   ├── /body
│   │   └── /recovery
│   │
│   ├── /goals
│   ├── /streak
│   ├── /achievements
│   ├── /records
│   └── /reports
│       ├── /weekly
│       └── /weekly/:reportId
│
└── /profile
    ├── /personal
    ├── /goals
    ├── /preferences
    ├── /integrations
    ├── /notifications
    ├── /appearance
    ├── /language
    ├── /email
    ├── /privacy
    ├── /support
    └── /subscription
```

---

[AIVO Navigation & Information Architecture](README.md) · Part 2 of 4 · [← Previous](01-navigation-philosophy.md) · [Next →](03-feature-mapping.md)
