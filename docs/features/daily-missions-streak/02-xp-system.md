> [AIVO Daily Missions & Streak](README.md) · Part 2 of 3 · [← Previous](01-product-goals.md) · [Next →](03-mvp.md)

# 16. XP System

XP represents consistency and participation.

Suggested XP:

Check-in +10
Log meal +10
Nutrition daily goal +20
Step target +20
Recovery activity +20
Workout +40
Daily goal +20 bonus
Perfect day +50 bonus
Weekly quest +100-250

XP SHOULD NOT represent calories burned.

XP SHOULD NOT directly represent fitness ability.

---

# 17. Levels

Optional gamification layer:

Level 1 Beginner
Level 5 Consistent
Level 10 Active
Level 20 Dedicated
Level 30 Athlete
Level 50 Elite

Level is calculated from lifetime XP.

Level should NEVER reset.

---

# 18. Achievements

Examples:

🔥 First Flame
Complete first Daily Goal

🔥 Week Warrior
7-day streak

🔥 Unstoppable
30-day streak

🔥 Century
100-day streak

💪 Strong Start
Complete 10 workouts

🥗 Nutrition Master
Hit nutrition target 30 times

😴 Recovery Master
Complete 20 recovery days

🏆 Consistency King
Complete 100 Daily Goals

---

# 19. AI Mission Generation

AI Coach may recommend missions, but deterministic business rules remain
responsible for streak calculation.

Architecture:

User Data
↓
Analysis Engine
↓
Goal + Recovery + Schedule
↓
Mission Rule Engine
↓
AI Personalization
↓
Daily Missions

AI SHOULD:

- personalize wording
- recommend useful missions
- prioritize missions
- explain why a mission matters

AI SHOULD NOT:

- directly change streak values
- directly award XP
- directly mark missions complete
- override verified activity data

---

# 20. Automatic Mission Completion

Whenever possible, missions should complete automatically.

Examples:

Apple Health / Health Connect
↓
8,142 steps
↓
Step Mission
↓
✓ Complete

Workout Tracking
↓
Workout Completed
↓
✓ Workout Mission

Nutrition
↓
Protein 128 / 120g
↓
✓ Protein Mission

Sleep Data
↓
7h 22m
↓
✓ Sleep Mission

Manual interaction should only be required when automatic verification
is impossible.

---

# 21. Mission Data Model

DailyMission

- id
- userId
- date
- type
- title
- description
- target
- currentValue
- unit
- difficulty
- xpReward
- status
- source
- createdAt
- completedAt

MissionStatus:

PENDING
IN_PROGRESS
COMPLETED
SKIPPED
FAILED

MissionSource:

SYSTEM
PLAN
AI
USER
HEALTH_DATA

---

# 22. Daily Progress

DailyProgress

- userId
- date
- earnedXP
- requiredXP
- totalAvailableXP
- goalCompleted
- perfectDay
- completedMissionCount
- totalMissionCount

---

# 23. Streak Data

UserStreak

- userId
- currentStreak
- longestStreak
- lastSuccessfulDate
- streakFreezeCount
- totalSuccessfulDays
- totalPerfectDays

---

# 24. Core Streak Logic

At the end of each local user day:

IF earnedXP >= requiredXP

    dailyGoal = COMPLETED

    streak += 1

ELSE IF streakFreezeAvailable

    use streak freeze

    streak remains unchanged

ELSE

    streak = 0

Timezone MUST use the user's local timezone.

Never calculate streak boundaries using UTC directly.

---

# 25. Mission Personalization

Daily mission generation should consider:

- primary fitness goal
- workout schedule
- nutrition targets
- recovery
- available time
- recent completion rate
- health data
- injuries / limitations
- user preferences

Example:

Beginner user:

3-4 simple missions/day

Regular user:

4-6 missions/day

Advanced user:

5-7 missions/day

Avoid overwhelming new users.

---

# 26. Adaptive Difficulty

Mission difficulty should adapt over time.

Example:

Week 1:

Walk 4,000 steps

Week 2:

Walk 5,000 steps

Week 4:

Walk 7,000 steps

But:

If completion rate < 50%

reduce difficulty.

If completion rate > 85% for 2 weeks

slightly increase difficulty.

The goal is consistency, not maximum difficulty.

---

# 27. Notifications

Examples:

Morning:

🔥 Your 12-day streak continues today.
3 missions are ready.

Afternoon:

2 missions left.

A 10-minute walk gets you close
to today's goal.

Evening:

🔥 40 / 50 XP

One small mission left to keep
your 18-day streak alive.

After completion:

🔥 STREAK SAVED

19 days and counting.

Notifications MUST have:

- quiet hours
- frequency limits
- opt-out
- timezone awareness

---

# 28. UX Principles

DO:

✓ Celebrate consistency
✓ Reward recovery
✓ Make missions achievable
✓ Automate tracking
✓ Personalize missions
✓ Show clear progress

DO NOT:

✗ Shame users
✗ Punish rest days
✗ Require exercise every day
✗ Require opening AIVO just to preserve streak
✗ Generate impossible missions late in the day
✗ Depend entirely on AI for streak calculation

---

# 29. Dashboard Integration

Dashboard:

┌──────────────────────────────┐
│ 🔥 18 DAY STREAK │
│ │
│ Today's Missions │
│ ████████░░ 40 / 50 XP │
│ │
│ ✓ Breakfast +10 │
│ ✓ Protein +20 │
│ ✓ Check-in +10 │
│ ○ Walk 10 min +10 │
│ │
│ 1 mission until Daily Goal │
└──────────────────────────────┘

---

# 30. AI Coach Integration

AI Coach should understand mission progress.

Example:

User:
"I don't have time to train today."

Coach:

"No problem. Today doesn't need to be
a full workout day.

A 10-minute walk plus your nutrition
target will complete your Daily Goal."

Coach should help preserve consistency without encouraging unsafe behavior.

---

[AIVO Daily Missions & Streak](README.md) · Part 2 of 3 · [← Previous](01-product-goals.md) · [Next →](03-mvp.md)
