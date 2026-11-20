> [AIVO Navigation & Information Architecture](README.md) · Part 1 of 4 · [Next →](02-plan-navigation.md)

# 1. Navigation Philosophy

AIVO navigation is organized around **user intent**, not individual features.

Each primary destination answers one question:

| Navigation | User Question                  |
| ---------- | ------------------------------ |
| Home       | What matters today?            |
| Plan       | What should I do?              |
| Coach      | What should I do and why?      |
| Progress   | Am I getting better?           |
| Profile    | How is AIVO configured for me? |

Primary navigation:

```text
Home | Plan | Coach | Progress | Profile
```

Do NOT create one navigation tab per feature.

Bad:

```text
Home
Workout
Nutrition
Missions
Analysis
Reports
Coach
Settings
```

Good:

```text
Home
Plan
Coach
Meals
Progress
Profile
```

Features live inside these six user-intent areas.

---

# 2. Global Navigation

```text
AIVO
│
├── PUBLIC
│   ├── Landing Page
│   └── Authentication
│
├── ONBOARDING
│
└── APP
    │
    ├── Home
    ├── Plan
    ├── Coach
    ├── Progress
    └── Profile
```

---

# 3. Complete Navigation Tree

```text
AIVO
│
├── PUBLIC
│   │
│   ├── Landing Page
│   │   ├── Hero
│   │   ├── Features
│   │   ├── How AIVO Works
│   │   ├── AI Coach
│   │   ├── Nutrition
│   │   ├── Progress
│   │   └── Get Started
│   │
│   └── Authentication
│       ├── Sign In
│       ├── Google Login
│       ├── Facebook Login
│       ├── Email OTP
│       ├── Verify OTP
│       └── Authentication Callback
│
├── ONBOARDING
│   │
│   ├── Welcome
│   ├── About You
│   ├── Primary Goal
│   ├── Body Information
│   ├── Activity Level
│   ├── Fitness Experience
│   ├── Workout Preferences
│   ├── Nutrition Preferences
│   ├── Schedule
│   ├── Physical Limitations
│   ├── Notification Preferences
│   ├── Initial Plan Generation
│   └── Complete
│
└── APP
    │
    ├── HOME
    │   │
    │   ├── Today
    │   │
    │   ├── Daily Summary
    │   │
    │   ├── Daily Missions
    │   │   ├── Mission List
    │   │   ├── Mission Detail
    │   │   └── Mission Completion
    │   │
    │   ├── Streak
    │   │   ├── Current Streak
    │   │   ├── Daily Goal
    │   │   └── Streak Calendar
    │   │
    │   ├── Today's Workout
    │   ├── Today's Nutrition
    │   ├── Recovery Snapshot
    │   ├── AIVO Insight
    │   └── Quick Actions
    │
    ├── PLAN
    │   │
    │   ├── Today
    │   ├── Calendar
    │   │
    │   ├── Workout
    │   │   ├── Today's Workout
    │   │   ├── Workout Plan
    │   │   ├── Exercise Detail
    │   │   ├── Start Workout
    │   │   ├── Active Workout
    │   │   ├── Workout Summary
    │   │   └── Workout History
    │   │
    │   ├── Nutrition
    │   │   ├── Today
    │   │   ├── Meal Plan
    │   │   ├── Meal Detail
    │   │   ├── Log Meal
    │   │   ├── Capture Food
    │   │   ├── AI Food Analysis
    │   │   ├── Calories
    │   │   ├── Macros
    │   │   ├── Water
    │   │   └── Nutrition History
    │   │
    │   ├── Daily Missions
    │   │
    │   └── Weekly Plan
    │       ├── Workout Targets
    │       ├── Nutrition Targets
    │       ├── Recovery Targets
    │       └── Weekly Goals
    │
    ├── COACH
    │   │
    │   ├── AIVO Coach
    │   │   ├── New Conversation
    │   │   ├── Conversation
    │   │   └── Conversation History
    │   │
    │   ├── Suggested Questions
    │   ├── Today's Recommendation
    │   ├── Workout Guidance
    │   ├── Nutrition Guidance
    │   ├── Recovery Guidance
    │   └── Goal Guidance
    │
    ├── PROGRESS
    │   │
    │   ├── Overview
    │   │
    │   ├── Analysis
    │   │   ├── Overall
    │   │   ├── Workout
    │   │   ├── Nutrition
    │   │   ├── Activity
    │   │   ├── Body
    │   │   ├── Sleep
    │   │   └── Recovery
    │   │
    │   ├── Goals
    │   │   ├── Current Goal
    │   │   ├── Goal Progress
    │   │   └── Goal History
    │   │
    │   ├── Streak
    │   │   ├── Current Streak
    │   │   ├── Longest Streak
    │   │   ├── Calendar
    │   │   └── Perfect Days
    │   │
    │   ├── Achievements
    │   ├── Personal Records
    │   │
    │   ├── Weekly Reports
    │   │   ├── Latest Report
    │   │   ├── Report Detail
    │   │   └── Report History
    │   │
    │   └── Trends
    │       ├── 7 Days
    │       ├── 30 Days
    │       ├── 3 Months
    │       └── Custom Range
    │
    └── PROFILE
        │
        ├── Profile
        │   ├── Personal Information
        │   ├── Body Information
        │   └── Fitness Profile
        │
        ├── My Goals
        │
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
        │   ├── Daily Missions
        │   ├── Workout
        │   ├── Nutrition
        │   ├── Streak
        │   └── Weekly Report
        │
        ├── Appearance
        │   ├── System
        │   ├── Light
        │   └── Dark
        │
        ├── Language
        │
        ├── Email Preferences
        │   └── Weekly Report
        │
        ├── Privacy & Data
        │   ├── Health Data
        │   ├── AI Data
        │   ├── Export Data
        │   └── Delete Account
        │
        ├── Help & Support
        │
        └── Sign Out
```

---

# 4. Mobile Navigation

Mobile uses six primary bottom-navigation destinations.

```text
┌────────────────────────────────────────────────────┐
│                                                    │
│                  PAGE CONTENT                      │
│                                                    │
├────────┬─────────┬─────────┬────────┬─────────┬─────────┤
│   ●    │    ◉    │    ✦    │   🍽    │    ↗    │    ○    │
│ Home   │  Plan   │  Coach  │ Meals  │Progress │ Profile │
└────────┴─────────┴─────────┴────────┴─────────┴─────────┘
```

Recommended icons:

```text
Home
→ House

Plan
→ CalendarDays

Coach
→ AIVO Symbol

Meals
→ UtensilsCrossed

Progress
→ ChartNoAxesCombined

Profile
→ UserRound
```

AIVO Coach SHOULD use the AIVO symbol instead of a generic robot icon.

---

# 5. Home Navigation

Home answers:

> **What matters today?**

```text
HOME
│
├── Greeting
│
├── Daily Progress
│   └── 40 / 50 XP
│
├── Daily Missions
│   ├── Mission
│   ├── Mission
│   └── Mission
│
├── Streak
│   └── 🔥 18 Days
│
├── Today's Workout
│
├── Today's Nutrition
│
├── Recovery
│
├── AIVO Insight
│
└── Quick Actions
```

Recommended UI:

```text
Good Morning

🔥 18 Day Streak

Today's Progress

████████░░
40 / 50 XP

Daily Missions

✓ Morning Check-in
✓ Log Breakfast
✓ Protein Progress
○ Walk 10 min

────────────────────

Today's Workout

Push Day
45 min

[ START WORKOUT ]

────────────────────

Nutrition

1,340 / 2,100 kcal

Protein
92 / 140g

────────────────────

AIVO Insight

You're on track today.

────────────────────

Quick Actions

[ Start Workout ]
[ Log Food      ]
[ Ask AIVO      ]
```

Home SHOULD show summary and action.

Detailed analytics belong under Progress.

---

[AIVO Navigation & Information Architecture](README.md) · Part 1 of 4 · [Next →](02-plan-navigation.md)
