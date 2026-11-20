> [AIVO Pricing, Subscription & Feature Limits](README.md) · Part 5 of 8 · [← Previous](04-nutrition-image-storage.md) · [Next →](06-contextual-upgrade.md)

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
  },

  "NUTRITION_REPORT": {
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
  },

  "NUTRITION_REPORT": {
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

[AIVO Pricing, Subscription & Feature Limits](README.md) · Part 5 of 8 · [← Previous](04-nutrition-image-storage.md) · [Next →](06-contextual-upgrade.md)
