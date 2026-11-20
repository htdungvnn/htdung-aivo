> [AIVO Product Review](README.md) · Part 5 of 5 · [← Previous](04-data-minimization.md)

# 42. Timezone

Use a shared UserDay concept.

```text
UserDay {
  localDate
  timeZone
  startAt
  endAt
}
```

Apply consistently to:

```text
Today
Missions
Streak
Nutrition
Schedule
Body
Recovery
Weekly Report
```

Commercial quota windows may use UTC if intentionally designed that way, but APIs should expose authoritative `resetAt` rather than asking clients to calculate it.

---

# 43. Idempotency & Concurrency

Important mutations should support idempotency:

```text
nutrition scans
meal creation
meal plans
Coach messages where appropriate
mission completion
schedule mutation
billing checkout
```

Use:

```text
Idempotency-Key
```

Generation processes must also be concurrency-safe:

```text
missions
schedule
weekly reports
trial grants
```

Use database uniqueness constraints and conflict-safe writes rather than relying only on:

```text
if not exists
→ insert
```

---

# 44. Quota Lifecycle

Use an explicit state machine:

```text
AVAILABLE
   ↓
RESERVED
   ├── success → COMMITTED
   └── failure → RELEASED
```

Reservations require:

```text
id
userId
feature
quantity
status
idempotencyKey
createdAt
expiresAt
```

TTL prevents quota from becoming permanently locked if execution stops after reservation.

---

# 45. Early Beta vs Paid Launch

Separate the milestones.

## Early Beta

Objective:

```text
Does AIVO provide enough value
that people repeatedly use it?
```

Use:

```text
Free Early Access
limited testers
legal/privacy foundations
safety
telemetry
feedback
willingness-to-pay experiment
```

## Paid Launch

Only after positive signals, complete/validate:

```text
appropriate business setup

tax/accounting obligations

payment

subscription contracts

consumer protection

e-commerce obligations

store requirements
```

Do not assume `free` means privacy/safety obligations disappear.

---

# 46. Bootstrap Strategy

AIVO is currently:

```text
Solo founder

Limited budget

Pre-revenue / early stage

Not yet proven PMF
```

Optimize learning per VND.

```text
LOCAL DEVELOPMENT
        ↓
WEB / LIMITED EARLY ACCESS
        ↓
10 REAL USERS
        ↓
Do they use it?
   ├── NO → FIX
   └── YES
        ↓
20 USERS
        ↓
Retention signal?
   ├── NO → FIX
   └── YES
        ↓
MOBILE BETA
        ↓
20–50 USERS
        ↓
Would they pay?
   ├── NO → FIX VALUE
   └── YES
        ↓
COMMERCIAL / LEGAL SETUP
        ↓
PAYMENT
        ↓
PAID MVP
```

Do not spend heavily merely to make AIVO look like a mature startup.

---

# 47. Spending Priorities

Prioritize:

```text
1. Product quality
2. Privacy/security
3. Core infrastructure
4. Real beta users
5. Required AI usage
6. Store distribution when justified
7. Focused legal/accounting validation
8. Payment
9. Marketing after retention signals
```

Deprioritize:

```text
office
large SaaS stack
paid ads before retention
expensive AI everywhere
unnecessary infrastructure
more features
complex company infrastructure before needed
```

---

# 48. MVP Success Criteria

AIVO succeeds when:

```text
User finishes onboarding
↓
understands their personal plan
↓
takes meaningful action
↓
returns
↓
finds tracking easy
↓
uses contextual Coach
↓
understands progress
↓
views Weekly Report
↓
wants next week's plan
↓
is willing to pay
↓
subscribes
↓
continues receiving value
↓
retains
```

Feature count is not a success metric.

---

# 49. Master V1 Priorities

## Product / Retention

```text
★★★★★ Onboarding
★★★★★ Personal Plan
★★★★★ Today
★★★★★ Contextual Coach
★★★★★ Progress
★★★★★ Weekly Report
★★★★★ Trial Journey
★★★★★ Contextual Paywall
```

## Trust / Legal

```text
★★★★★ Privacy
★★★★★ Consent
★★★★★ Data Minimization
★★★★★ Security
★★★★★ Health Safety
★★★★★ AI Safety
★★★★★ Allergy Safety
★★★★★ Data Controls
★★★★★ Subscription Transparency
```

## Technical

```text
★★★★★ Versioning
★★★★★ Idempotency
★★★★★ Timezone correctness
★★★★★ Concurrency safety
★★★★★ Quota correctness
★★★★★ Safety orchestration
```

## Not V1

```text
Social Feed
Community
Friends
Leaderboard
Marketplace
Many More AI Agents
Complex Achievements
Broad Wearable Ecosystem
Paid Acquisition Before Retention
```

---

# 50. Master Review Rule

For every proposed change ask:

```text
Does this make AIVO easier to use?

Does this make AIVO more useful?

Does this make AIVO more personal?

Does this tell the user what to do next?

Does this help demonstrate progress?

Does this improve retention?

Does this increase trust?

Does this improve safety?

Does this reduce privacy/legal risk?

Does this increase perceived paid value?
```

If the answers are mostly:

```text
NO
```

it is probably not a V1 priority.

---

# 51. Final Direction

AIVO should not win because it has more features.

It should win because it feels:

```text
EASY
+
PERSONAL
+
USEFUL
+
SUPPORTIVE
+
TRUSTWORTHY
+
CONTINUOUS
```

Desired user psychology:

```text
"AIVO understands me."
        ↓
"I know what to do."
        ↓
"It's easy to follow."
        ↓
"AIVO understands what I've been doing."
        ↓
"I can see my progress."
        ↓
"AIVO adapts with me."
        ↓
"I trust AIVO."
        ↓
"I want AIVO to keep helping me."
        ↓
"I'm willing to pay."
```

AIVO's final V1 formula is:

```text
PERSONAL VALUE
      +
SIMPLE DAILY UX
      +
CONTEXTUAL AI
      +
VISIBLE PROGRESS
      +
WEEKLY PROOF
      +
PRIVACY
      +
SAFETY
      +
TRUST

        ↓

   RETENTION

        ↓

WILLINGNESS TO PAY

        ↓

SUSTAINABLE AIVO
```

The goal for V1 is therefore not:

```text
MORE FEATURES
MORE AI
MORE CHARTS
```

The goal is:

> Build the smallest version of AIVO that users can understand, trust, use repeatedly, see real value from, and eventually want to pay to continue using.

---

[AIVO Product Review](README.md) · Part 5 of 5 · [← Previous](04-data-minimization.md)
