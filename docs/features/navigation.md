# AIVO Navigation & Information Architecture

> **Better Every Day.**
>
> Status: Implemented
> Implementation notes: [`docs/features/navigation-implementation.md`](./navigation-implementation.md)

This document defines the global navigation, information architecture, routes,
deep links, and feature entry points for AIVO Web and Mobile.

This file is the **source of truth for AIVO navigation**.

---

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

# 12. Feature Mapping

| Feature Document            | Primary Navigation | Secondary Entry |
| --------------------------- | ------------------ | --------------- |
| `landing-page.md`           | Public             | -               |
| `auth.md`                   | Authentication     | Landing         |
| `onboarding.md`             | Onboarding         | Profile         |
| `dashboard.md`              | Home               | -               |
| `daily-missions-streak.md`  | Home               | Plan / Progress |
| `nutrition.md`              | Plan               | Home / Coach    |
| `coach-ai.md`               | Coach              | Home            |
| `analysis.md`               | Progress           | Home            |
| `weekly-report.md`          | Progress           | Email / Push    |
| `dark-mode-localization.md` | Profile            | Global          |
| `subscription.md`          | Profile            | Paywall         |
| `branding.md`               | Global             | All screens     |
| `api-reference.md`          | Infrastructure     | -               |

Implementation documents such as:

```text
analysis-implementation.md
dashboard-implementation.md
```

DO NOT create navigation destinations.

---

# 13. Cross-Feature Navigation

```text
HOME
 │
 ├── Today's Workout
 │        ↓
 │      PLAN
 │        ↓
 │   Active Workout
 │
 ├── Nutrition
 │        ↓
 │      PLAN
 │        ↓
 │    Nutrition
 │
 ├── Daily Mission
 │        ↓
 │      PLAN
 │        ↓
 │     Missions
 │
 ├── AIVO Insight
 │        ↓
 │      COACH
 │
 └── Weekly Progress
          ↓
       PROGRESS
```

---

# 14. Weekly Report Deep Link

Email:

```text
Your AIVO Weekly Report

[ VIEW FULL REPORT ]
         │
         ↓
```

Web:

```text
/progress/reports/weekly/:reportId
```

Mobile:

```text
aivo://progress/reports/weekly/:reportId
```

Authentication handling:

```text
Deep Link
    ↓
Authenticated?
    │
 ┌──┴──┐
 │     │
YES    NO
 │     │
 ↓     ↓
Open   Login
Report  │
        ↓
     Return URL
        │
        ↓
      Report
```

Never redirect to Home after authentication when a valid return route exists.

---

# 15. Notification Deep Links

```text
Daily Mission
→ /plan/missions

Workout Reminder
→ /plan/workout/:workoutId

Nutrition Reminder
→ /plan/nutrition/today

Streak
→ /progress/streak

Weekly Report
→ /progress/reports/weekly/:reportId

AI Insight
→ /coach
```

Notifications SHOULD open the most relevant destination instead of Home.

---

# 16. Quick Actions

Quick actions allow fast access without creating more navigation tabs.

```text
                 ＋
                 │
       ┌─────────┴─────────┐
       │                   │
   Start Workout       Log Food
       │                   │
   Capture Food       Log Weight
       │                   │
       └─────────┬─────────┘
                 │
              Ask AIVO
```

Recommended actions:

```text
Start Workout
Log Food
Capture Food
Log Weight
Ask AIVO
```

---

# 17. Authentication Flow

```text
Landing
   ↓
Authentication
   ↓
Google / Facebook / Email OTP
   ↓
Authenticated
   │
   ├── New User
   │      ↓
   │  Onboarding
   │      ↓
   │    Home
   │
   └── Existing User
          ↓
         Home
```

Deep-link authentication:

```text
Deep Link
   ↓
Authentication
   ↓
Original Destination
```

---

# 18. Onboarding Flow

Primary app navigation SHOULD NOT appear during onboarding.

```text
Welcome
   ↓
About You
   ↓
Goal
   ↓
Body Information
   ↓
Activity
   ↓
Fitness Experience
   ↓
Workout Preferences
   ↓
Nutrition Preferences
   ↓
Schedule
   ↓
Plan Generation
   ↓
Complete
   ↓
Home
```

Progress indicator:

```text
Step 4 of 9

████████░░░░
```

Onboarding progress SHOULD survive app restarts.

---

# 19. Navigation State

Switching primary tabs SHOULD preserve nested state where reasonable.

Example:

```text
Progress
    ↓
Nutrition Analysis
```

User switches:

```text
Progress
→ Coach
```

Then returns:

```text
Coach
→ Progress
```

Preferred destination:

```text
Nutrition Analysis
```

NOT automatically:

```text
Progress Overview
```

---

# 20. Future Feature Placement

New features SHOULD be mapped to existing user intents whenever possible.

```text
Workout
→ Plan

Realtime Workout Coach
→ Plan > Workout > Active Workout

Goals
→ Progress + Profile

Habit Tracker
→ Home + Plan

Recovery
→ Home + Progress

Sleep
→ Home + Progress

Hydration
→ Home + Plan

Health Data Integration
→ Profile > Integrations

Notifications
→ Profile > Notifications

Achievements
→ Progress

Challenges
→ Home + Progress

AI Plan
→ Plan + Coach

AIVO Memory
→ Coach + Profile

Monthly Report
→ Progress > Reports

Year in Review
→ Progress > Reports
```

Future navigation:

```text
AIVO
│
├── HOME
│   ├── Today
│   ├── Daily Missions
│   ├── Streak
│   ├── Workout
│   ├── Nutrition
│   ├── Recovery
│   └── AI Insight
│
├── PLAN
│   ├── Today
│   ├── Calendar
│   ├── Workout
│   ├── Nutrition
│   ├── Recovery
│   ├── Habits
│   └── Weekly Plan
│
├── COACH
│   ├── Chat
│   ├── Recommendations
│   ├── Workout Guidance
│   ├── Nutrition Guidance
│   ├── Recovery Guidance
│   └── Plan Adjustment
│
├── PROGRESS
│   ├── Overview
│   ├── Goals
│   ├── Body
│   ├── Workout
│   ├── Nutrition
│   ├── Activity
│   ├── Sleep
│   ├── Recovery
│   ├── Streak
│   ├── Achievements
│   ├── Personal Records
│   ├── Trends
│   └── Reports
│       ├── Weekly
│       ├── Monthly
│       └── Year in Review
│
└── PROFILE
    ├── Personal Information
    ├── Goals
    ├── Preferences
    ├── Integrations
    ├── Notifications
    ├── Appearance
    ├── Language
    ├── Email Preferences
    ├── AI & Personalization
    ├── Privacy & Data
    ├── Help
    └── Sign Out
```

---

# 21. Accessibility

Navigation MUST support:

- Keyboard navigation
- Screen readers
- Visible focus states
- Accessible labels
- Text scaling
- Reduced motion
- WCAG AA contrast where applicable

Recommended minimum mobile touch target:

```text
44 × 44 px
```

Do NOT identify navigation state using color alone.

Use:

```text
Icon
+
Label
+
Active state
```

---

# 22. Navigation Analytics

Recommended events:

```text
navigation_tab_opened
screen_viewed
quick_action_opened
quick_action_selected
deep_link_opened
navigation_back
coach_opened_from_context
```

Example:

```json
{
  "event": "navigation_tab_opened",
  "tab": "progress",
  "source": "bottom_navigation"
}
```

Generic navigation analytics MUST NOT contain sensitive health values.

---

# 23. Rules for New Features

Before adding a new primary navigation destination:

```text
Does this feature represent
a completely new user intent?

          │
      ┌───┴───┐
      │       │
     YES      NO
      │       │
      ↓       ↓
 Evaluate   Place under
 new tab    existing tab
```

Examples:

```text
Sleep
Recovery
Hydration
Habits
Achievements
Weekly Reports
```

SHOULD NOT automatically become primary tabs.

---

# 24. Source of Truth

Navigation consumes requirements from:

```text
branding.md
auth.md
onboarding.md
dashboard.md
daily-missions-streak.md
nutrition.md
coach-ai.md
analysis.md
weekly-report.md
dark-mode-localization.md
```

Implementation-specific documents:

```text
analysis-implementation.md
dashboard-implementation.md
api-reference.md
```

do NOT independently define navigation.

When requirements conflict:

```text
Visual Identity
→ branding.md

Navigation / Routing
→ navigation.md

Feature Behavior
→ related feature .md

Technical API Contract
→ api-reference.md

Feature Implementation
→ *-implementation.md
```

---

# 25. Cursor Implementation Rules

Before implementing an AIVO screen:

```text
1. Read branding.md

2. Read navigation.md

3. Read the related feature specification

4. Determine:
   - Parent navigation destination
   - Route
   - Entry points
   - Exit points
   - Deep-link behavior
   - Authentication requirements

5. Implement screen

6. Verify:
   - Mobile navigation
   - Web navigation
   - Back behavior
   - Deep linking
   - Authentication redirect
   - Dark mode
   - Localization
   - Accessibility
```

A feature is NOT complete merely because its screen exists.

A completed feature MUST be reachable through the intended navigation flow.

---

# 26. Final AIVO Information Architecture

```text
                         AIVO
                          │
          ┌───────────────┼───────────────┐
          │               │               │
        PUBLIC        ONBOARDING          APP
                                          │
                  ┌────────┬────────┬──────┼─────────┬─────────┐
                  │        │        │      │         │
                HOME      PLAN    COACH  PROGRESS  PROFILE
                  │        │        │      │         │
                  ↓        ↓        ↓      ↓         ↓
                TODAY      DO     GUIDE  IMPROVE     ME
```

Mental model:

```text
HOME

"What matters today?"


PLAN

"What should I do?"


COACH

"What should I do and why?"


PROGRESS

"Am I getting better?"


PROFILE

"How is AIVO configured for me?"
```

---

# 27. Core Navigation Principle

AIVO SHOULD NOT become:

```text
Feature
   ↓
More Features
   ↓
More Navigation
   ↓
More Menus
   ↓
User Confusion
```

AIVO SHOULD remain:

```text
UNDERSTAND ME
      ↓
TELL ME WHAT MATTERS
      ↓
HELP ME ACT
      ↓
SHOW MY PROGRESS
      ↓
ADAPT TO ME
      ↓
BETTER EVERY DAY.
```
