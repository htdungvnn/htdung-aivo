> [AIVO Navigation & Information Architecture](README.md) · Part 3 of 4 · [← Previous](02-plan-navigation.md) · [Next →](04-accessibility.md)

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
→ /home/missions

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

[AIVO Navigation & Information Architecture](README.md) · Part 3 of 4 · [← Previous](02-plan-navigation.md) · [Next →](04-accessibility.md)
