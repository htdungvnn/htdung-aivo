> [AIVO Pricing, Subscription & Feature Limits](README.md) · Part 3 of 8 · [← Previous](02-free-schedule.md) · [Next →](04-nutrition-image-storage.md)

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

[AIVO Pricing, Subscription & Feature Limits](README.md) · Part 3 of 8 · [← Previous](02-free-schedule.md) · [Next →](04-nutrition-image-storage.md)
