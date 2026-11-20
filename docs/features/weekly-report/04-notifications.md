> [AIVO Weekly Report](README.md) · Part 4 of 4 · [← Previous](03-ai-architecture.md)

# 36. Notifications

When report is generated:

Push:

📊 Your weekly report is ready

You completed 89% of your missions
and maintained a 12-day streak.

Tap:

→ Weekly Report

Email and push notification preferences must be independent.

---

# 37. Empty Week

If activity is extremely low:

Do NOT send:

"YOU FAILED THIS WEEK"

Use:

YOUR WEEK WITH AIVO

"We didn't get enough activity data
to build your normal weekly analysis.

Start with one small goal this week."

CTA:

START THIS WEEK

Streak, missed workouts and other metrics should remain factual without using shame-based language.

---

# 38. First Weekly Report

If there is no previous report:

Do NOT display fake comparisons.

Show:

FIRST WEEK WITH AIVO

Instead of:

↑ 0%

Trend state:

NO_BASELINE

Comparison becomes available after the second report.

---

# 39. MVP

## Phase 1

- Weekly aggregation
- Workout summary
- Nutrition summary
- Daily Mission summary
- Streak
- Goal progress
- Previous-week comparison
- Basic AI summary
- Responsive email
- Email preferences
- Report history

## Phase 2

- Recovery
- Health data
- Achievements
- Next Week Focus
- Automatic creation of new missions
- Push notification

## Phase 3

- Long-term trends
- Monthly report
- Quarterly report
- AI adaptive planning
- Advanced report personalization

---

# 40. Acceptance Criteria

Weekly Report is considered successful when:

1. Only one weekly report is generated per period.
2. Week boundaries follow user's timezone.
3. Missing data is not treated as zero.
4. Metrics are calculated deterministically.
5. AI does not invent metrics.
6. Previous-week comparison uses equivalent periods.
7. Email supports mobile and desktop.
8. User can disable Weekly Report emails.
9. Failure sending email does not lose the report.
10. Email retry cannot generate duplicate reports.
11. User can open the full report inside AIVO.
12. Next Week Focus can feed Daily Missions.

---

# 41. AIVO Feedback Loop

                    USER ACTIVITY
                          │
          ┌───────────────┼───────────────┐
          ↓               ↓               ↓
       WORKOUT         NUTRITION       RECOVERY
          │               │               │
          └───────────────┼───────────────┘
                          ↓
                   DAILY MISSIONS
                          ↓
                       STREAK
                          ↓
                    ANALYSIS ENGINE
                          ↓
                  ┌─────────────────┐
                  │  WEEKLY REPORT  │
                  └────────┬────────┘
                           ↓
                     AI INSIGHTS
                           ↓
                   NEXT WEEK FOCUS
                           ↓
                     AI PLAN UPDATE
                           ↓
                    DAILY MISSIONS
                           ↓
                         ...

---

[AIVO Weekly Report](README.md) · Part 4 of 4 · [← Previous](03-ai-architecture.md)
