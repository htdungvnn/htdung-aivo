# AIVO Pricing, Subscription & Feature Limits

> Status: Implemented (Phase 1)
> The implementation is built from
> [`docs/plans/2026-11-15-subscription.md`](../plans/2026-11-15-subscription.md)
> and documented in
> [`docs/features/subscription-implementation.md`](./subscription-implementation.md).
> The plans, the entitlements, the trial, the usage metering, the `/billing/*`
> endpoints and the subscription screens are on the request path. The payment
> provider, the annual purchase, the AI cost metering and the analytics of the
> trial are the remaining items of the specification.

## 1. Overview

AIVO should use a freemium subscription model designed around three goals:

1. Make onboarding extremely easy with a **7-day full Premium trial**
2. Keep infrastructure and AI cost predictable
3. Reach positive unit economics even at approximately **100 paying users/month**

Product positioning:

> **AIVO — Better Every Day.**

AIVO is not selling "access to AI."

AIVO is selling:

```text
Understand Me
    ↓
Plan For Me
    ↓
Guide Me
    ↓
Track Me
    ↓
Adapt For Me
```

The subscription model therefore should monetize:

```text
Personalization

AI usage

Automation

Long-term analysis

Advanced planning

Advanced Coach capabilities
```

while keeping core health tracking accessible.

---

# 2. Pricing Strategy

Recommended plans:

```text
7-Day Trial
     ↓
Free
     ↓
Plus
     ↓
Pro
```

Recommended Vietnam-first pricing:

```text
FREE
0 VND

PLUS
79,000 VND / month

PRO
149,000 VND / month
```

Annual pricing:

```text
PLUS ANNUAL
790,000 VND / year

PRO ANNUAL
1,490,000 VND / year
```

Equivalent discount:

```text
Pay for approximately 10 months

Get approximately 2 months free
```

Recommended UI:

```text
Monthly | Annual - Save ~17%
```

---

# 3. Why These Prices

AIVO is launching Vietnam-first.

The entry paid price must therefore remain low enough for consumer adoption while still leaving substantial margin over AI + Cloudflare infrastructure.

Recommended positioning:

```text
Free

Acquire + retain users


79K Plus

Main conversion plan


149K Pro

AI-heavy / highly engaged users
```

Do NOT launch with too many plans.

Avoid:

```text
Free

Basic

Essential

Plus

Premium

Pro

Ultimate
```

Recommended:

```text
FREE
PLUS
PRO
```

---

# 4. 7-Day Premium Trial

Every eligible new user receives:

```text
7 DAYS OF PRO
```

Trial starts after:

```text
Authentication

+

Onboarding Completion
```

NOT immediately after account creation.

Reason:

A user may register but not complete onboarding until later.

Starting the trial too early wastes the user's evaluation period.

---

# 5. Trial Lifecycle

```text
REGISTERED
      ↓
ONBOARDING
      ↓
ONBOARDING_COMPLETED
      ↓
TRIAL_STARTED
      ↓
7 DAYS PRO ACCESS
      ↓
TRIAL_ENDING
      ↓
SUBSCRIBED?
   ┌──────┴──────┐
   │             │
  YES            NO
   │             │
   ▼             ▼
PAID PLAN       FREE
```

---

# 6. Trial Rules

Trial:

```text
Duration

7 days


Access

PRO features


Payment Required

Recommended: NO for initial launch


Automatic Charge

NO


Trial Per User

1
```

Do not require a card for the first version.

This reduces signup friction.

Prevent obvious trial abuse using:

```text
Verified account

OAuth identity

Verified email

Internal abuse signals

Trial history
```

Avoid aggressive device fingerprinting for MVP unless abuse becomes material.

---

# 7. Trial Notification Flow

Day 0:

```text
🎉 Your 7-day AIVO Pro trial has started.

Your personal AI Coach, advanced analysis,
meal planning, and adaptive scheduling are unlocked.

[Explore Pro]
```

Day 4:

```text
3 days left in your Pro trial

So far this week:

3 workouts completed
82% nutrition adherence
🔥 4 day streak

[Continue with Pro]
```

Day 6:

```text
Your Pro trial ends tomorrow.

Keep your AI Coach, adaptive plans and
advanced insights.

149,000đ / month

[Continue with Pro]
```

After expiration:

```text
Your Pro trial has ended.

Your data is still here.

You can continue with AIVO Free,
or upgrade anytime.

[Compare Plans]
```

Never delete:

```text
Historical workouts

Nutrition history

Body measurements

Previous reports

User profile
```

merely because a subscription expires.

---

# 8. Free Plan

Price:

```text
0 VND / month
```

Purpose:

```text
User Acquisition

Habit Formation

Retention

Product Discovery
```

Free must be genuinely useful.

Do not make it a useless demo.

---

# 9. Free Features

Include:

```text
Authentication

Onboarding

Dashboard

Basic Nutrition Tracking

Manual Food Logging

Workout History

Body Measurements

Basic Progress Charts

Basic Daily Missions

Basic Streak

Basic Schedule

Profile

Dark Mode

Vietnamese

English
```

AI should be deliberately limited.

---

# 10. Free Nutrition

Include:

```text
Manual food logging

Food search

Daily calories

Macro tracking

Daily nutrition summary
```

AI food photo scans:

```text
3 scans / week
```

Meal recommendations:

```text
3 AI recommendations / week
```

Meal planning:

```text
NOT INCLUDED
```

---

# 11. Free AI Coach

Recommended:

```text
10 AI Coach messages / week
```

Suitable for:

```text
Simple questions

Workout explanations

Basic nutrition questions

Basic wellness guidance
```

Complex reasoning can be restricted.

Important:

Health safety functionality MUST NOT be paywalled.

Examples:

```text
Emergency detection

Safety warnings

High-risk symptom escalation
```

must still work for Free users.

---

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

# 26. Pro Schedule

Include:

```text
Advanced weekly planning

Continuous adaptive planning

Recovery-aware scheduling

Nutrition-aware planning

Workout-aware planning

Behavior-aware planning

AI Coach schedule actions
```

Full AI planning:

```text
100 / month
```

Again:

```text
Move

Conflict detection

Recurring events

Simple rescheduling
```

should be deterministic and should NOT consume AI quota.

---

# 27. Pro Analysis

Include:

```text
Full history

Long-term trends

Advanced AI explanation

Behavior pattern analysis

Recovery pattern analysis

Workout progression

Nutrition correlation

Goal forecasting
```

Important:

Forecast values themselves should come from:

```text
packages/analytics
```

where deterministic calculation is possible.

AI explains the result.

---

# 28. Pro Health AI

Include generous access to:

```text
General wellness Q&A

Nutrition Q&A

Workout Q&A

Sleep Q&A

Recovery Q&A

Personal AIVO-data explanations

Health education
```

Recommended quota:

```text
300 Health AI conversations / month
```

Health safety features remain available on every plan.

Do NOT paywall:

```text
Emergency warnings

Crisis routing

Medical escalation

Safety information
```

---

# 29. Feature Matrix

| Feature                |    Free |      Plus |         Pro |
| ---------------------- | ------: | --------: | ----------: |
| Price/month            |      0đ |       79K |        149K |
| 7-day trial            |     Pro |       Pro |         Pro |
| Dashboard              |       ✓ |         ✓ |           ✓ |
| Onboarding             |       ✓ |         ✓ |           ✓ |
| Nutrition tracking     |       ✓ |         ✓ |           ✓ |
| Manual food logging    |       ✓ |         ✓ |           ✓ |
| AI food scans          |  3/week |     50/mo |      200/mo |
| Meal recommendations   |  3/week |    100/mo |      500/mo |
| Weekly meal plans      |       — |      4/mo |       20/mo |
| Workout tracking       |       ✓ |         ✓ |           ✓ |
| Offline realtime Coach |       ✓ |         ✓ |           ✓ |
| AI Coach               | 10/week |    200/mo |    1,000/mo |
| Basic schedule         |       ✓ |         ✓ |           ✓ |
| AI schedule planning   |  1/week |     20/mo |      100/mo |
| Adaptive replanning    |       — |         ✓ |           ✓ |
| Daily Missions         |       ✓ |         ✓ |           ✓ |
| Streak                 |       ✓ |         ✓ |           ✓ |
| Basic analytics        |  7 days |         ✓ |           ✓ |
| Advanced analytics     |       — | 12 months |        Full |
| Weekly report          |   Basic |        AI | Advanced AI |
| Health AI              | Limited |  Standard |    Advanced |
| Health safety          |       ✓ |         ✓ |           ✓ |
| AI explanations        | Limited |         ✓ |           ✓ |
| Long-term patterns     |       — |   Limited |           ✓ |

---

# 30. Recommended Paywall Strategy

Do NOT paywall:

```text
Data

Tracking

Safety

Basic Progress

Offline Workout Tracking
```

Monetize:

```text
AI

Automation

Convenience

Planning

Advanced Analysis

Long-Term Intelligence
```

This gives AIVO a clean value proposition:

```text
FREE

Track


PLUS

Understand + Plan


PRO

Adapt + Optimize
```

---

# 31. Why Offline Coach Should Be Free

Realtime workout analysis:

```text
Camera
 ↓
MediaPipe
 ↓
Local Feature Extraction
 ↓
Exercise State Machine
 ↓
Formula / Rule Engine
 ↓
TTS
```

runs on:

```text
USER DEVICE
```

Therefore cloud inference cost is approximately:

```text
$0
```

for the realtime prediction loop.

This is strategically valuable.

AIVO can provide a strong Free feature without materially increasing server AI expense.

---

# 32. Cloudflare Cost Model

AIVO's architecture is especially cost-friendly at small scale.

Cloudflare Workers pricing currently starts its Paid plan at a **$5/month minimum**, including **10 million requests/month** and **30 million CPU-ms/month** before usage overages of $0.30 per additional million requests and $0.02 per additional million CPU-ms. 【1-b4ed4d】

At approximately:

```text
100 users
```

normal AIVO API traffic should generally be far below:

```text
10,000,000 dynamic requests/month
```

unless there is a bug, runaway polling, or an incorrectly implemented realtime workload.

---

# 33. Workers AI Cost

Cloudflare Workers AI pricing currently provides:

```text
10,000 neurons/day free
```

and charges:

```text
$0.011 / 1,000 neurons
```

above that allocation on Workers Paid. 【2-7d14b9】

Current examples include:

```text
Llama 3.2 1B Instruct

Input
$0.027 / 1M tokens

Output
$0.201 / 1M tokens
```

and:

```text
Llama 3.2 3B Instruct

Input
$0.051 / 1M tokens

Output
$0.335 / 1M tokens
```

while Llama 3.2 11B Vision Instruct is priced at approximately:

```text
$0.049 / 1M text input tokens

$0.676 / 1M output tokens
```

according to the current Workers AI catalog. 【2-7d14b9】

This supports AIVO's:

```text
Cheap Model First
```

architecture.

---

# 34. Important AI Cost Principle

Never calculate subscription quotas assuming:

```text
1 user request
=
1 expensive LLM call
```

Correct system:

```text
User Request
      ↓
Can deterministic code answer?
      │
     YES
      ↓
     $0 AI
```

Otherwise:

```text
AI Request
      ↓
Cheap Model Sufficient?
      │
     YES
      ↓
CHEAP_TEXT
```

Otherwise:

```text
BALANCED_TEXT
```

Only exceptional cases:

```text
STRONG_REASONING
```

---

# 35. Cloudflare D1 / R2 / Queues Budget

At AIVO's initial scale, these services have relatively generous included allowances.

A current third-party summary of Cloudflare's published rates lists the Paid-plan allowances around:

```text
D1

25B rows read / month
50M rows written / month
5 GB storage


R2

10 GB storage free allocation
1M Class A operations
10M Class B operations


Queues

1M operations / month
```

with usage-based charges beyond those allowances. 【3-947cd8】【4-6dad25】

For AIVO's first 100 users, raw infrastructure is therefore unlikely to be the dominant operating expense.

AI usage and third-party services deserve more attention.

---

# 36. Nutrition Image Storage

Do NOT permanently keep every nutrition photo unless necessary.

Recommended:

```text
Upload Image
     ↓
R2 Temporary Object
     ↓
Vision Processing
     ↓
Store Structured Result
     ↓
Delete Original
```

Suggested retention:

```text
24 hours
```

unless:

```text
user explicitly wants photo history
```

This reduces:

```text
Storage

Privacy exposure

R2 operations

Long-term compliance burden
```

---

# 37. Unit Economics Target

AIVO should target:

```text
Gross Margin

>= 75%
```

Prefer:

```text
80-90%
```

for subscription software before marketing, salaries and taxes.

Meaning:

```text
Revenue / Paying User

79,000đ
```

should ideally have variable platform costs far below:

```text
~19,750đ
```

and preferably:

```text
< 8,000 - 12,000đ
```

for normal Plus usage.

For Pro:

```text
149,000đ
```

target normal variable platform cost:

```text
< 20,000 - 30,000đ / user / month
```

These are internal margin targets, not estimates of actual Cloudflare bills.

---

# 38. 100 Paying User Scenario

Assume:

```text
100 paying users
```

Suggested distribution:

```text
70 Plus

30 Pro
```

Monthly subscription revenue:

```text
Plus

70 × 79,000
=
5,530,000 VND


Pro

30 × 149,000
=
4,470,000 VND
```

Total:

```text
10,000,000 VND / month
```

---

# 39. Revenue at 100 Paying Users

```text
MRR

≈ 10,000,000 VND
```

ARR run-rate:

```text
≈ 120,000,000 VND
```

before:

```text
Payment Fees

Cloud Infrastructure

AI

Email

App Store Fees

Tax

Support

Marketing

Engineering
```

---

# 40. Conservative Small-Scale Platform Budget

For planning purposes, reserve:

```text
Cloudflare base

~$5/month
```

plus variable AI/storage/queue/database usage. Cloudflare Workers Paid has a $5/month minimum. 【1-b4ed4d】

For 100 paying users, an internal planning reserve could be:

```text
Cloudflare Workers / API

150K - 300K VND


Workers AI

500K - 1.5M VND


R2 / D1 / Queues

100K - 300K VND


Email / Monitoring / Misc infrastructure

300K - 700K VND
```

Planning envelope:

```text
Infrastructure + AI

~1.05M - 2.8M VND/month
```

Important:

These numbers are **AIVO budgeting assumptions**, not quoted Cloudflare prices.

Real costs should be measured from production telemetry before final pricing is locked.

---

# 41. Example Profitability Model

Example:

```text
Revenue

10,000,000đ
```

Assume infrastructure + AI reserve:

```text
2,000,000đ
```

Assume payment processing reserve:

```text
400,000đ
```

Then contribution profit:

```text
10,000,000
-
2,000,000
-
400,000

=

7,600,000đ / month
```

Contribution margin:

```text
76%
```

This excludes:

```text
Developer time

Marketing

Company expenses

Income/corporate taxes

Customer support

App Store / Play billing fees

Legal / accounting costs
```

Therefore:

> "100 users = profitable business"

should NOT be assumed.

More accurately:

> "100 paying users can make AIVO infrastructure-positive and contribution-margin-positive."

---

# 42. Payment Processing

Payment fees should be modeled separately from infrastructure.

For reference, Stripe's published general Standard pricing currently lists:

```text
2.9% + $0.30
```

per successful domestic card transaction, with additional charges possible for international cards and currency conversion. 【5-fc881c】

For AIVO's Vietnam-first product:

```text
Do NOT hardcode 2.9% + $0.30
as the production Vietnam assumption.
```

Payment-provider availability, Vietnam pricing, VND settlement, taxes and mobile-store requirements should be validated before launch.

Use:

```text
PaymentProviderAdapter
```

rather than coupling subscriptions directly to one processor.

---

# 43. Mobile Subscription Warning

Because AIVO has:

```text
iOS

Android
```

subscription economics must also account for:

```text
Apple App Store rules

Google Play rules

Store commission

Subscription eligibility

External purchase rules
```

Do NOT calculate profitability from web payment processing alone.

Create separate channels:

```text
WEB

IOS

ANDROID
```

and calculate contribution margin per channel.

---

# 44. Subscription Domain Model

```ts
type SubscriptionPlan = "FREE" | "PLUS" | "PRO";

type SubscriptionStatus =
  "FREE" | "TRIALING" | "ACTIVE" | "PAST_DUE" | "CANCELED" | "EXPIRED";

type Subscription = {
  id: string;

  userId: string;

  plan: SubscriptionPlan;

  status: SubscriptionStatus;

  billingInterval?: "MONTHLY" | "ANNUAL";

  trialStartedAt?: string;

  trialEndsAt?: string;

  currentPeriodStartedAt?: string;

  currentPeriodEndsAt?: string;

  cancelAtPeriodEnd: boolean;

  provider?: string;

  providerCustomerId?: string;

  providerSubscriptionId?: string;

  createdAt: string;

  updatedAt: string;
};
```

---

# 45. Entitlement Architecture

Do NOT scatter checks like:

```ts
if (user.plan === "PRO")
```

through feature code.

Create:

```text
Subscription
      ↓
Entitlements
      ↓
Feature Access
```

Example:

```ts
type Entitlement = {
  feature: string;

  enabled: boolean;

  monthlyLimit?: number;

  weeklyLimit?: number;

  dailyLimit?: number;
};
```

---

# 46. Entitlement Examples

Free:

```json
{
  "AI_COACH": {
    "enabled": true,
    "weeklyLimit": 10
  },

  "NUTRITION_SCAN": {
    "enabled": true,
    "weeklyLimit": 3
  },

  "AI_SCHEDULE": {
    "enabled": true,
    "weeklyLimit": 1
  },

  "ADVANCED_ANALYTICS": {
    "enabled": false
  }
}
```

Plus:

```json
{
  "AI_COACH": {
    "enabled": true,
    "monthlyLimit": 200
  },

  "NUTRITION_SCAN": {
    "enabled": true,
    "monthlyLimit": 50
  },

  "AI_SCHEDULE": {
    "enabled": true,
    "monthlyLimit": 20
  },

  "ADVANCED_ANALYTICS": {
    "enabled": true
  }
}
```

---

# 47. AI Usage Domain

Track usage separately from subscription.

```text
AIUsage

id

userId

feature

operation

modelTier

inputTokens

outputTokens

neurons

estimatedCost

billingPeriod

createdAt
```

This allows AIVO to calculate:

```text
AI Cost / User

AI Cost / Feature

AI Cost / Plan

AI Cost / Paid User

AI Cost / Successful Request
```

---

# 48. Hard Cost Guard

Every paid plan requires an internal monthly AI budget.

Example planning thresholds:

```text
FREE

AI variable cost target
<= 5,000đ/user/month


PLUS

AI variable cost target
<= 12,000đ/user/month


PRO

AI variable cost target
<= 30,000đ/user/month
```

These are initial internal targets.

Production telemetry should replace assumptions.

---

# 49. Soft Limit vs Hard Limit

Do NOT show users:

```text
You spent $0.23 of AI.
```

Show product limits:

```text
AI Coach messages

Nutrition scans

AI plans
```

Internally track:

```text
Token usage

Neuron usage

Estimated cost
```

Flow:

```text
Feature Limit
      ↓
Internal Cost Guard
      ↓
AI Router
```

---

# 50. Cost Guard Responses

If an individual user unexpectedly burns AI budget:

```text
Normal Request
      ↓
Cost Budget Check
      ↓
Approaching Limit
      ↓
Route To Cheaper Model
      ↓
Reduce Context
      ↓
Cache
```

Do NOT reduce safety quality.

Particularly for Health AI:

```text
Safety Checks
Emergency Detection
```

must continue regardless of plan or monthly AI usage.

---

# 51. Billing API

Recommended endpoints:

```text
GET  /billing/plans

GET  /billing/subscription

GET  /billing/entitlements

GET  /billing/usage

POST /billing/checkout

POST /billing/portal

POST /billing/cancel

POST /billing/resume

POST /billing/restore

POST /billing/webhooks/:provider
```

Trial:

```text
GET /billing/trial
```

---

# 52. Billing Authority

Key AIVO principle continues:

> Business rules live in exactly one place: the API.

Therefore:

```text
mobile
   │
   ├─────┐
   │     ▼
   │    API
   │     │
web ─────┘
         │
         ▼
Subscription Service
         │
         ▼
Entitlement Service
         │
         ▼
Usage Service
```

Clients MUST NOT independently determine paid access.

---

# 53. Feature Access Flow

```text
User Requests Feature
        ↓
API Authentication
        ↓
Entitlement Check
        ↓
Available?
   ┌────┴────┐
   │         │
  YES        NO
   │         │
   ▼         ▼
Usage     Upgrade
Check     Required
   │
   ▼
Execute
   │
   ▼
Record Usage
```

---

# 54. Usage Reservations

For potentially expensive operations:

```text
Nutrition Vision Scan

Complex Coach

Large AI Plan
```

prefer:

```text
Check Limit
      ↓
Reserve Usage
      ↓
Run AI
      ↓
Success?
  ┌───┴───┐
  │       │
 YES      NO
  │       │
  ▼       ▼
Commit   Release
Usage    Reservation
```

This avoids charging quota for failed provider requests.

---

# 55. Upgrade UX

Good paywall:

```text
You've used your 3 free AI food scans this week.

Upgrade to AIVO Plus for:

✓ 50 scans / month

✓ Personalized meal recommendations

✓ Weekly meal planning

✓ AI Coach

79,000đ / month

[Start Plus]

[Not Now]
```

Bad paywall:

```text
Premium Feature

Subscribe.
```

Always explain:

```text
What the user gets

Why it matters

Price

Alternative
```

---

# 56. Contextual Upgrade

Use contextual upgrade prompts instead of constant advertising.

Examples:

After Free scan limit:

```text
Unlock more food scans
```

After viewing Analysis:

```text
Understand this trend with AI
```

After Weekly Report:

```text
Unlock personalized weekly insights
```

After Schedule:

```text
Let AIVO automatically adapt your schedule
```

---

# 57. Trial Conversion UX

During trial, mark paid value:

```text
PRO
```

Example:

```text
AI Coach                         PRO

Advanced Weekly Analysis         PRO

Adaptive Schedule                PRO
```

But avoid intrusive banners on every screen.

The user should naturally discover why Pro has value.

---

# 58. Trial Analytics

Track:

```text
trial_started

trial_day_1_active

trial_day_3_active

trial_day_5_active

trial_expiring

trial_converted

trial_expired

trial_to_plus

trial_to_pro
```

Also:

```text
trial_ai_coach_used

trial_nutrition_scan_used

trial_schedule_generated

trial_weekly_report_viewed
```

This allows identification of the features that actually drive conversion.

---

# 59. Subscription Analytics

Track:

```text
MRR

ARR

ARPU

ARPPU

Free → Trial

Trial → Paid

Trial → Plus

Trial → Pro

Plus → Pro

Pro → Plus

Paid → Churn

Monthly Churn

Annual Churn
```

Critical:

```text
AI Cost Per Paid User
```

and:

```text
Contribution Margin Per Paid User
```

---

# 60. Margin Monitoring

Admin:

```text
Subscription Economics

Paying Users
100

MRR
10.0M VND

AI Cost
1.1M VND

Infrastructure
400K VND

Payment Cost
400K VND

Contribution
8.1M VND

Contribution Margin
81%
```

The values above are illustrative.

Actual dashboard values MUST come from production billing and usage data.

---

# 61. Feature Cost Dashboard

```text
AI COST BY FEATURE

AI Coach
      41%

Nutrition Vision
      29%

Schedule
      11%

Weekly Report
      8%

Health AI
      7%

Other
      4%
```

This helps answer:

```text
Which feature is expensive?

Which plan is profitable?

Which quota should change?

Which model should be replaced?
```

---

# 62. Kill Switches

Critical for AI cost control.

Environment / remote configuration:

```text
AI_COACH_ENABLED

AI_NUTRITION_SCAN_ENABLED

AI_SCHEDULE_ENABLED

AI_HEALTH_ENABLED

AI_WEEKLY_REPORT_ENABLED
```

Also:

```text
MAX_DAILY_AI_COST

MAX_MONTHLY_AI_COST
```

If abnormal spending occurs:

```text
Alert

↓

Route cheaper

↓

Rate limit

↓

Disable non-critical AI
```

Health safety pathways should NOT be disabled.

---

# 63. Fair Use

Pro should feel generous but must still have protection against automation or abuse.

Fair use examples:

```text
Automated scripted requests

Account sharing

Bot traffic

Bulk image processing

Using AIVO AI as an external API

Intentional quota circumvention
```

Normal users should almost never encounter fair-use restrictions.

---

# 64. Grandfathering

If pricing changes:

```text
Existing subscribers
```

may retain:

```text
Old Plan Price
```

for a defined period.

Store:

```text
priceVersion
```

Example:

```text
AIVO_PLUS_V1

79,000 VND
```

Future:

```text
AIVO_PLUS_V2

99,000 VND
```

Never infer historical pricing from current config.

---

# 65. Pricing Config

Do NOT hardcode prices throughout clients.

Use:

```text
SubscriptionPlan
```

Example:

```ts
type PlanConfig = {
  id: "FREE" | "PLUS" | "PRO";

  priceVersion: string;

  monthlyPriceVnd: number;

  annualPriceVnd: number;

  entitlements: Entitlement[];
};
```

Clients retrieve:

```text
GET /billing/plans
```

---

# 66. Recommended Launch Pricing

Final recommendation:

```text
AIVO FREE

0đ

For building healthy habits


AIVO PLUS

79,000đ / month

790,000đ / year

For people who want AIVO to
understand and plan for them


AIVO PRO

149,000đ / month

1,490,000đ / year

For people who want AIVO to
continuously adapt and optimize
their wellness plan
```

All new eligible users:

```text
7 DAYS AIVO PRO FREE

No card required
```

---

# 67. Recommended Default Selection

Pricing page:

```text
FREE

0đ

[Continue Free]


PLUS                 MOST POPULAR

79K / month

[Start 7-Day Trial]


PRO

149K / month

[Start 7-Day Trial]
```

However, because the trial itself unlocks Pro:

```text
Start Free Trial
      ↓
7-Day Pro
      ↓
Choose Plus / Pro
```

is an even simpler onboarding journey.

---

# 68. 100-User Objective

If "100 users" means:

```text
100 REGISTERED users
```

AIVO should NOT expect profitability.

Many will remain Free.

The economically useful milestone is:

```text
100 PAYING users
```

Recommended target mix:

```text
70 Plus

30 Pro
```

giving:

```text
MRR ≈ 10M VND
```

before fees and operating costs.

A more realistic acquisition funnel could look like:

```text
1,000 Registered Users

↓

500 Meaningfully Activated

↓

250 Use Trial Actively

↓

100 Paying

↓

~10M VND MRR
```

This is a planning scenario, not a predicted conversion rate.

Actual conversion rates should replace assumptions as soon as AIVO has production cohorts.

---

# 69. Break-Even Formula

Do not hardcode:

```text
100 users = break even
```

Calculate dynamically:

```text
Contribution Per Paying User

=

ARPPU

-

AI Variable Cost

-

Infrastructure Variable Cost

-

Payment Fee

-

Store Fee

-

Variable Support Cost
```

Then:

```text
Break-Even Paying Users

=

Fixed Monthly Costs
────────────────────────────
Average Contribution/User
```

Example:

```text
Fixed operating costs

5,000,000đ


Average contribution

75,000đ/user
```

Break-even:

```text
5,000,000
─────────
75,000

≈ 67 paying users
```

If fixed costs are:

```text
15,000,000đ
```

the same product would need:

```text
~200 paying users
```

Therefore profitability depends far more on:

```text
Team Cost

Marketing Cost

Store Commission

Support

Tax
```

than raw Cloudflare infrastructure at AIVO's first 100 users.

---

# 70. Recommended KPI Targets

Initial product targets:

```text
Trial Activation

> 60% use at least one Pro AI feature


Trial → Paid

Target for experimentation:
10-25%


Paid Plan Mix

Plus
60-80%

Pro
20-40%


AI Cost / Revenue

Target
< 15%


Infrastructure + AI / Revenue

Target
< 20%


Contribution Margin

Target
> 70%
```

These are AIVO internal targets, not industry guarantees.

---

# 71. Optimize Conversion Before Raising Price

Before increasing price, test:

```text
Trial onboarding

Paywall timing

Plus vs Pro positioning

Annual discount

AI quotas

Feature discovery

Weekly report engagement

AI Coach engagement
```

A user who never discovers:

```text
Adaptive Schedule

Meal Planning

AI Coach

Weekly Insights
```

will not understand why AIVO costs:

```text
149K/month
```

even if the feature is excellent.

---

# 72. What NOT To Do

Do NOT launch:

```text
Unlimited expensive AI
```

Do NOT:

```text
Use strongest AI model for every request
```

Do NOT:

```text
Start trial before onboarding completion
```

Do NOT:

```text
Delete historical data after downgrade
```

Do NOT:

```text
Paywall safety
```

Do NOT:

```text
Calculate analytics with LLM
```

Do NOT:

```text
Trust client-side entitlement checks
```

Do NOT:

```text
Assume web payment processor fees
represent iOS / Android economics
```

---

# 73. Cost Optimization Loop

```text
AI Usage
      ↓
Record Real Cost
      ↓
Aggregate Per Feature
      ↓
Aggregate Per Plan
      ↓
Calculate Cost/User
      ↓
Compare Against Revenue
      ↓
Too Expensive?
   ┌───────┴────────┐
   │                │
  NO               YES
   │                │
   ▼                ▼
Continue      Optimize Router
                   ↓
              Reduce Context
                   ↓
                 Cache
                   ↓
          Move Logic To Code
                   ↓
             Adjust Quota
```

Quota should be the last optimization lever after removing waste.

---

# 74. Recommended Implementation Order

```text
1. Subscription tables

2. Plan configuration

3. Entitlement service

4. 7-day Pro trial

5. Usage tracking

6. AI cost tracking

7. Feature guards

8. Upgrade UI

9. Web billing

10. Mobile billing

11. Billing webhooks

12. Subscription analytics

13. Cost dashboard

14. Annual plans
```

Do not build complex billing analytics before core entitlements work reliably.

---

# 75. D1 Migration

Suggested:

```text
0009_billing
```

Tables:

```text
subscription_plans

subscriptions

subscription_events

feature_usage

ai_usage

billing_customers

billing_transactions
```

Optional later:

```text
subscription_prices

promotion_codes

billing_experiments
```

---

# 76. Critical Invariants

The API MUST enforce:

```text
One active subscription per user

One introductory trial per eligible user

Entitlements always resolved server-side

Usage updates are atomic

Webhook processing is idempotent

Duplicate payment events are safe

AI quota cannot be bypassed by a client

Downgrade never deletes user history

Expired subscriptions fall back safely

Safety functionality is never blocked by plan limits
```

---

# 77. Relationship With AI Routing

`pricing.md` defines:

```text
WHAT

the user is entitled to.
```

`ai-routing.md` defines:

```text
HOW

AIVO fulfills the request cheaply.
```

Flow:

```text
Subscription Plan
      ↓
Entitlement
      ↓
Feature Request
      ↓
Usage Limit
      ↓
AI Routing
      ↓
Cheapest Capable Model
      ↓
Cost Tracking
```

These systems MUST remain separate.

---

# 78. Relationship With Existing Architecture

AIVO's two existing principles remain unchanged:

> **Every number is computed by deterministic code. AI explains numbers, it never produces them.**

and:

> **Business rules live in exactly one place: the API.**

Subscription adds a third principle:

> **Paid access is controlled by server-side entitlements, never by UI visibility.**

A fourth principle should govern AI economics:

> **If deterministic code can perform the task, do not spend an AI inference on it.**

---

# 79. Final Recommended Model

```text
                         AIVO
                           │
                           ▼
                       7 DAY PRO
                         TRIAL
                           │
                 ┌─────────┴─────────┐
                 │                   │
                 ▼                   ▼
                FREE                PAID
                                      │
                              ┌───────┴───────┐
                              │               │
                              ▼               ▼
                            PLUS              PRO
                           79K/mo            149K/mo
                              │               │
                              └───────┬───────┘
                                      │
                                      ▼
                                 Entitlements
                                      │
                                      ▼
                                  AI Router
                                      │
                    ┌─────────────────┼─────────────────┐
                    │                 │                 │
                    ▼                 ▼                 ▼
                 NO AI          CHEAP MODEL       STRONG MODEL
                    │                 │                 │
                    └─────────────────┼─────────────────┘
                                      │
                                      ▼
                                 Cost Tracking
                                      │
                                      ▼
                                Margin Control
```

Final pricing recommendation:

```text
FREE

0đ


PLUS

79,000đ/month
790,000đ/year


PRO

149,000đ/month
1,490,000đ/year


NEW USERS

7-day Pro trial
No card required
```

At:

```text
70 Plus
+
30 Pro
```

AIVO generates:

```text
~10,000,000 VND MRR
```

from 100 paying subscribers.

Given Cloudflare Workers' low $5 base platform cost, generous included request capacity, and usage-based Workers AI pricing, AIVO's architecture is well suited to keeping platform variable cost small at this scale, provided `ai-routing.md` is actually implemented and expensive AI calls remain bounded. 【2-7d14b9】【1-b4ed4d】

The central business rule should therefore be:

> **Free builds the habit. Plus sells planning and intelligence. Pro sells continuous AI adaptation.**

---

# Referral Program (2026-11-20)

Approved by the owner on 2026-11-20: the invited friend gets 3 days, the inviter gets 1 day.

## Rules

```text
Invited friend      +3 days of AIVO Pro, added to their trial
Inviter             +1 day of access for each friend who redeems
Inviter limit       30 rewarded friends
Redeem window       the first 14 days after the trial started
One code per user   a user redeems at most one code, ever
```

## Eligibility

- A friend can redeem a code only when AIVO granted them a trial. The trial is bound to the account, the OAuth identities and the emails, so a second account of the same person has no trial and can never redeem its own code.
- A user never redeems their own code.
- Two users never reward each other in both directions.
- After 30 rewarded friends, a new friend still gets their 3 days and the inviter gets nothing.

## Days of access

- A user in a trial gets the days added to the end of the trial.
- A user whose trial ended, or who never had one, gets AIVO Pro from now for the days. The start of the trial is kept, so the trial is never granted again.
- A paying user keeps their plan and their paid period gets longer.

## Flow

```text
Invite link  https://web.aivo.website/?ref=CODE
      ↓
Home page keeps the code in the browser
      ↓
Sign in → onboarding → trial starts
      ↓
The web app redeems the kept code once
```

The code can also be typed on the subscription screen of both clients.

## Endpoints

```text
GET  /billing/referral
POST /billing/referral/redeem
```
