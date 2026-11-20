> [AIVO Pricing, Subscription & Feature Limits](README.md) · Part 4 of 8 · [← Previous](03-pro-schedule.md) · [Next →](05-entitlement-architecture.md)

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

[AIVO Pricing, Subscription & Feature Limits](README.md) · Part 4 of 8 · [← Previous](03-pro-schedule.md) · [Next →](05-entitlement-architecture.md)
