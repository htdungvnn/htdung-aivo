# AIVO Daily Missions & Streak

> Status: Implemented (Phase 1 / MVP)
> Implementation notes: [`docs/features/daily-missions-streak-implementation.md`](./daily-missions-streak-implementation.md)

## 1. Overview

Daily Missions & Streak turns healthy behaviors into small daily objectives.

Instead of requiring users to complete an entire workout every day, AIVO creates
a personalized set of achievable daily missions based on:

- User goals
- Workout plan
- Nutrition plan
- Recovery state
- Recent activity
- Current streak
- Available time
- AI Coach recommendations

Core loop:

Daily Missions
↓
Take Action
↓
Mission Progress
↓
Daily Goal Complete
↓
🔥 Streak
↓
Reward / Progress
↓
Next Day

---

# 2. Product Goals

The feature should:

- Encourage users to open AIVO every day
- Build sustainable healthy habits
- Increase workout consistency
- Increase nutrition tracking consistency
- Avoid punishing legitimate rest days
- Give users small achievable goals
- Connect Nutrition, Workout, AI Coach and Analysis
- Make long-term fitness progress feel visible

---

# 3. Home Widget

The Dashboard should contain a Daily Missions widget.

Example:

🔥 12 DAY STREAK

Today's Goal
████████░░ 80%

4 / 5 missions completed

✓ Log breakfast
✓ Drink 2L water
✓ Walk 6,000 steps
✓ Protein ≥ 100g
○ 10 min mobility

        Continue

---

# 4. Daily Mission Types

## 4.1 Workout Missions

Examples:

- Complete today's workout
- Complete 20 minutes of exercise
- Complete 3 exercises
- Walk 6,000 steps
- Walk 10,000 steps
- Complete 10 minutes of mobility
- Complete recovery workout
- Complete AI recommended workout

## 4.2 Nutrition Missions

Examples:

- Log breakfast
- Log lunch
- Log dinner
- Log all meals today
- Stay within calorie target
- Reach protein target
- Eat vegetables twice
- Drink water target

## 4.3 Recovery Missions

Examples:

- Sleep ≥ 7 hours
- Complete recovery check-in
- Complete 10-minute stretching
- Take a recovery day
- Complete breathing exercise
- Avoid high-intensity training when recovery is low

Important:

Rest days MUST be considered valid healthy days.

AIVO should never require workouts every day just to protect the streak.

## 4.4 Habit Missions

Examples:

- Morning check-in
- Evening check-in
- Record body weight
- Complete today's plan
- Walk after lunch
- Reach step target
- Drink water after waking up

## 4.5 AI Missions

AI Coach can generate personalized missions.

Example:

User:

- slept 5h 40m
- trained legs yesterday
- recovery score low

Instead of:

❌ Complete heavy leg workout

AIVO generates:

AI Recovery Mission

○ Walk 20 minutes
○ Drink 2.5L water
○ Reach protein target
○ Get to bed before 23:00

---

# 5. Mission Difficulty

Every mission has difficulty:

EASY
MEDIUM
HARD

Example scoring:

Easy = 10 XP
Medium = 20 XP
Hard = 40 XP

Bonus mission = additional XP

---

# 6. Daily Goal

Users SHOULD NOT need to complete every mission.

Example:

Daily Missions

✓ Morning check-in +10 XP
✓ Log meals +20 XP
✓ Protein goal +20 XP
○ Workout +40 XP
○ 8,000 steps +20 XP

Daily XP:

50 / 50 XP

🔥 DAILY GOAL COMPLETE

This protects users from losing streaks simply because one mission cannot be
completed.

---

# 7. Streak System

A streak represents consecutive days where the user reaches the minimum Daily XP.

Example:

Mon ✓
Tue ✓
Wed ✓
Thu ✓
Fri ✓
Sat ✓
Sun ✓

🔥 7 DAY STREAK

## Streak Rules

A successful day:

dailyEarnedXP >= dailyRequiredXP

Example:

Required:
50 XP

Earned:
70 XP

Result:

streak + 1

---

# 8. Streak Calendar

Display activity similarly to a contribution calendar.

Example:

        NOVEMBER

M T W T F S S

🔥 🔥 🔥 🔥 🔥 🔥 🔥
🔥 🔥 🔥 ❄️ 🔥 🔥 🔥
🔥 🔥 ◯ ◯ ◯ ◯ ◯

Legend:

🔥 completed
❄️ streak protected
○ future
✕ missed

User can tap a day to see:

November 12

Completed:
✓ Workout
✓ Protein target
✓ Nutrition logging
✓ 8,000 steps

70 XP earned

---

# 9. Streak Freeze

AIVO should have a forgiving streak system.

Users occasionally:

- Travel
- Get sick
- Become busy
- Need recovery
- Forget to log data

Introduce:

❄️ Streak Freeze

Example:

🔥 28 DAY STREAK

Missed yesterday?

❄️ STREAK FREEZE USED

Your 28-day streak is safe.

Recommended rule:

Users receive:

1 Streak Freeze every 7 successful days

Maximum stored:

2

Do NOT monetize basic streak protection in MVP.

---

# 10. Recovery Protection

A key difference between AIVO and learning apps:

Fitness requires rest.

A planned rest day MUST NOT break the streak.

Example:

REST DAY

Today's missions:

✓ Recovery check-in
✓ Protein goal
✓ 6,000 steps
✓ Sleep target

Daily goal:

50 / 50 XP

🔥 STREAK CONTINUES

The system rewards following the plan,
not exercising every single day.

---

# 11. Perfect Day

Completing all primary missions creates a Perfect Day.

Example:

✨ PERFECT DAY

5 / 5 missions completed

+100 XP

🔥 14 Day Streak

Perfect Days should be tracked separately from streaks.

---

# 12. Weekly Missions

In addition to daily missions:

WEEKLY QUEST

Train 4 times

██████░░░░

3 / 4 workouts

Reward:
+200 XP

Examples:

- Complete 4 workouts
- Log nutrition 5 days
- Reach protein target 5 days
- Walk 50,000 steps
- Get 7h+ sleep for 5 nights

---

# 13. Challenge Missions

Occasionally AIVO can generate optional challenges.

Example:

⚡ WEEKEND CHALLENGE

Walk 15,000 steps this weekend

Reward:

+150 XP
🏆 Explorer Badge

Challenge missions MUST NOT affect the normal streak.

---

# 14. Milestones

Celebrate meaningful streak milestones.

Suggested milestones:

3 days
7 days
14 days
30 days
50 days
100 days
180 days
365 days

Example:

🔥 30 DAYS

Consistency unlocked.

You've completed your Daily Goal
for 30 consecutive days.

---

# 15. Personal Best

Track:

Current Streak
Longest Streak
Perfect Days
Total Active Days
Total XP
Weekly Completion Rate

Example:

Current

🔥 23 days

Personal Best

🔥 42 days

---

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

# 31. MVP

Phase 1:

- Daily missions
- Mission progress
- XP
- Daily Goal
- Current streak
- Longest streak
- Streak calendar
- Streak freeze
- Dashboard widget
- Basic notifications

Phase 2:

- Weekly quests
- Achievements
- Levels
- AI-generated missions
- Adaptive difficulty

Phase 3:

- HealthKit / Health Connect automatic missions
- Recovery-aware missions
- Challenges
- Advanced personalization
- Social challenges

---

# 32. Success Metrics

Track:

- Daily Mission Completion Rate
- Daily Goal Completion Rate
- 7-Day Streak Rate
- 30-Day Streak Rate
- Average Current Streak
- Streak Recovery Rate
- Missions Completed / DAU
- D7 retention
- D30 retention

Most important:

Daily Goal Completion Rate +
D7 / D30 retention

---

# 33. Core AIVO Loop

                     ┌──────────────┐
                     │   USER GOAL  │
                     └──────┬───────┘
                            ↓
                     ┌──────────────┐
                     │   AI PLAN    │
                     └──────┬───────┘
                            ↓
                   ┌────────────────┐
                   │ DAILY MISSIONS │
                   └───────┬────────┘
                           ↓
                   ┌────────────────┐
                   │   TAKE ACTION  │
                   └───────┬────────┘
                           ↓
                   ┌────────────────┐
                   │ TRACK PROGRESS │
                   └───────┬────────┘
                           ↓
                     🔥 STREAK
                           ↓
                   ┌────────────────┐
                   │    ANALYSIS    │
                   └───────┬────────┘
                           ↓
                    ┌──────────────┐
                    │   AI COACH   │
                    └──────┬───────┘
                           ↓
                      ADAPT PLAN
                           ↓
                    TOMORROW'S
                     MISSIONS
