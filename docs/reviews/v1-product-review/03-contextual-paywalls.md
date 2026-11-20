> [AIVO Product Review](README.md) · Part 3 of 5 · [← Previous](02-nutrition.md) · [Next →](04-data-minimization.md)

# 21. Contextual Paywalls

Show upgrade prompts when the user understands the value.

Example:

```text
[ Explain this trend ]

↓

AIVO Coach can explain this trend
using your recent nutrition,
training and body data.

[ Unlock with Plus ]
```

Avoid generic:

```text
PREMIUM FEATURE
BUY NOW
```

---

# 22. Notifications, Empty & Error States

Useful notifications:

```text
Your workout is planned for 18:30.

You have 38g protein remaining.

Your weekly report is ready.

Tomorrow's plan has been adjusted.
```

Avoid manipulative notifications.

Empty states should explain and provide an action:

```text
Track your first measurement

AIVO uses measurements to show
long-term progress.

[ Record weight ]
```

Errors should be human:

```text
AIVO Coach is temporarily unavailable.

Your plan and progress are safe.

[ Try again ]
```

Never expose provider/internal errors.

---

# 23. Motion & Haptics

Motion should be subtle.

```text
FAST         120–160ms
NORMAL       180–240ms
CELEBRATION  300–500ms
```

Tab animation:

```text
opacity      0.85 → 1
translateY   3–4px → 0
scale        1 → 1.06
duration     ~200ms
```

Use light haptics for:

- mission
- save
- workout completion

Use stronger celebration only for meaningful milestones.

Support Reduce Motion.

---

# 24. Product Analytics

Track funnel events:

```text
signup_completed
onboarding_completed
plan_generated
first_meal_logged
first_workout_completed
first_mission_completed
first_coach_message
nutrition_scan_completed
progress_viewed
weekly_report_viewed
paywall_viewed
plan_selected
checkout_started
subscription_started
```

Do not put raw sensitive health data into general product analytics.

Activation:

```text
onboarding completed
+
plan generated
+
≥ 2 meaningful actions
within 48 hours
```

Trial-success candidate:

```text
≥ 3 active days
+
≥ 1 workout
+
nutrition activity
+
≥ 1 Coach interaction
+
Weekly Report viewed
```

Measure which behaviors correlate with D7, D30 and paid conversion.

---

# 25. Willingness-to-Pay Test

Before enabling real payment:

```text
If AIVO continued helping you like this,
which option would you choose?

○ Free

○ Plus · 79,000₫/month

○ Pro · 149,000₫/month

○ I wouldn't continue
```

Track:

```text
preferred_plan
willingness_to_pay
reason_not_to_pay
```

If testers do not want to pay, improve the product before investing heavily in monetization infrastructure.

---

# 26. V1 Feature Freeze

Focus:

```text
★★★★★ Onboarding
★★★★★ Personal Plan
★★★★★ Home / Today
★★★★★ Easy Tracking
★★★★★ Contextual Coach
★★★★★ Progress
★★★★★ Weekly Report
★★★★★ Trial
★★★★★ Paywall
★★★★★ Subscription UX
```

Retention support:

```text
★★★★ Missions
★★★★ Streak
★★★★ Nutrition Scan
★★★★ Recovery
★★★★ Schedule Adaptation
★★★★ Notifications
```

Do NOT prioritize yet:

- social feed
- community
- friends
- leaderboard
- marketplace
- many more AI agents
- complex achievements
- excessive analytics
- broad wearable ecosystem

---

# 27. Legal-by-Design Objective

Legal must not mean:

> "Add Terms and Privacy links before launch."

Legal/privacy/safety requirements must influence:

```text
UX
data model
API
AI
analytics
nutrition
Coach
billing
marketing
account deletion
```

AIVO is positioned as:

```text
fitness
nutrition
wellness
planning
tracking
habit support
personalized guidance
```

Avoid unsupported claims about:

- diagnosis
- treatment
- cures
- disease prevention
- guaranteed weight loss
- guaranteed health outcomes
- replacing medical professionals

A disclaimer cannot compensate for functionality that actually behaves like an improperly positioned medical product.

---

# 28. Health Language

Prefer:

```text
AIVO estimates...

Based on the information you've logged...

Your current AIVO target...

Your training recovery estimate...

Consider...
```

Avoid inappropriate certainty:

```text
You are healthy.

You have fully recovered.

AIVO diagnosed...

This food is safe for your allergy.

You must consume exactly...
```

---

# 29. Required Legal Content

Before meaningful external beta:

```text
Terms of Service

Privacy Policy

Early Access / Beta Terms

Health & Wellness Disclaimer

AI Disclosure

Required Consent UX

Account/Data Deletion Information

Contact/Support Information
```

Before paid launch additionally validate:

```text
Subscription Terms

Cancellation Policy

Refund Policy

Payment Disclosure

Renewal Disclosure

Tax / Invoice obligations

Consumer protection obligations

E-commerce obligations

App Store rules

Google Play rules
```

Legal requirements and platform policies must be re-checked at launch time.

---

# 30. Legal Content Architecture

Recommended:

```text
packages/legal-content/

├── terms/
├── privacy/
├── health/
├── ai/
├── early-access/
├── subscription/
└── consent/
```

Support:

```text
vi
en
```

Web and mobile should use the same policy versions.

---

# 31. Consent

Do not use only:

```text
accepted = true
```

Use:

```ts
ConsentRecord {
  userId
  type
  version
  acceptedAt
  revokedAt?
}
```

Potential types:

```text
TERMS
PRIVACY
HEALTH_DATA
AI_PROCESSING
MARKETING
```

Version examples:

```text
terms_v1
privacy_v1
health_data_v1
ai_processing_v1
```

AIVO must know:

```text
WHAT
WHICH VERSION
WHEN
WITHDRAWN?
```

Do not combine materially different purposes into one giant checkbox when separate treatment is required.

---

[AIVO Product Review](README.md) · Part 3 of 5 · [← Previous](02-nutrition.md) · [Next →](04-data-minimization.md)
