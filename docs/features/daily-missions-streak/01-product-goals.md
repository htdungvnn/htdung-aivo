> [AIVO Daily Missions & Streak](README.md) · Part 1 of 3 · [Next →](02-xp-system.md)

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

[AIVO Daily Missions & Streak](README.md) · Part 1 of 3 · [Next →](02-xp-system.md)
