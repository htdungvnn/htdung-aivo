> [AIVO Pricing, Subscription & Feature Limits](README.md) · Part 2 of 8 · [← Previous](01-pricing-strategy.md) · [Next →](03-pro-schedule.md)

# 12. Free Schedule

Include:

```text
Today schedule

Manual schedule changes

Basic workout schedule

Basic meal reminders

Basic missions
```

Limit:

```text
AI full schedule generation

1 / week
```

Exclude:

```text
Continuous adaptive replanning

Advanced recovery-aware planning
```

---

# 13. Free Analysis

Include:

```text
7-day charts

Weight

Calories

Protein

Workout count

Streak
```

Exclude advanced AI explanations.

---

# 14. Free Weekly Report

Include:

```text
Basic Weekly Summary
```

Generated deterministically from:

```text
packages/analytics
```

Example:

```text
Workouts

3 / 4


Nutrition adherence

82%


Average sleep

6h 48m


Current streak

5 days
```

No AI narration necessary.

---

# 15. AIVO Plus

Recommended:

```text
79,000 VND / month

790,000 VND / year
```

Target:

```text
Users who actively track nutrition
and training but don't need unlimited AI.
```

This should be AIVO's recommended plan for most users.

---

# 16. Plus Features

Everything in Free plus:

```text
Higher AI Coach limits

More nutrition scans

Meal recommendations

Meal planning

Full weekly reports

Advanced charts

Advanced insights

AI schedule generation

Adaptive schedule

More historical analysis

AI-written explanations
```

---

# 17. Plus Nutrition

Recommended limits:

```text
AI Food Scan

50 / month


AI Meal Recommendations

100 / month


Weekly Meal Plans

4 / month


Meal Replacements

20 / month
```

Do not use:

```text
Unlimited
```

for expensive AI features.

---

# 18. Plus AI Coach

Recommended:

```text
200 messages / month
```

Most messages should route through:

```text
CHEAP_TEXT
```

Only complex questions use:

```text
BALANCED_TEXT
```

or:

```text
STRONG_REASONING
```

according to `ai-routing.md`.

---

# 19. Plus Schedule

Include:

```text
Unlimited deterministic edits

AI weekly schedule

Adaptive replanning

Recovery-aware scheduling

Nutrition-aware scheduling

Workout-aware scheduling
```

AI generation limit:

```text
20 full AI planning operations / month
```

Simple rescheduling does NOT count because it should use deterministic code.

---

# 20. Plus Analysis

Include:

```text
Full historical charts

Nutrition insights

Workout insights

Recovery insights

Movement trends

Goal progress

Habit analysis

AI explanation
```

History:

```text
12 months
```

---

# 21. Plus Weekly Report

Include:

```text
AI weekly report

Previous-week comparison

Nutrition insights

Workout insights

Recovery insights

Goal insights

In-app report

Email delivery
```

One report/week does not require an additional user-facing usage limit.

---

# 22. AIVO Pro

Recommended:

```text
149,000 VND / month

1,490,000 VND / year
```

Target:

```text
Power users

Highly active fitness users

Users heavily using AI Coach

Users wanting deeper personalization
```

---

# 23. Pro Features

Everything in Plus plus:

```text
Much higher AI limits

Advanced AI Coach

Deeper health & wellness Q&A

Complex multi-domain reasoning

Advanced planning

Advanced nutrition planning

Advanced recovery analysis

Long-term pattern analysis

Priority AI processing

Longer historical context
```

---

# 24. Pro AI Coach

Recommended:

```text
1,000 messages / month
```

But internally apply:

```text
Fair Use Policy
```

Most messages:

```text
CHEAP_TEXT
```

Complex:

```text
BALANCED_TEXT
```

High-value complex reasoning:

```text
STRONG_REASONING
```

Do NOT route all Pro messages through the most expensive model.

---

# 25. Pro Nutrition

Recommended:

```text
AI Food Scan

200 / month


AI Meal Recommendations

500 / month


Weekly Meal Plan

20 / month


Meal Replacements

100 / month
```

This effectively feels unlimited to normal users but keeps cost bounded.

---

[AIVO Pricing, Subscription & Feature Limits](README.md) · Part 2 of 8 · [← Previous](01-pricing-strategy.md) · [Next →](03-pro-schedule.md)
