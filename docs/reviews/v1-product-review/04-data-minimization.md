> [AIVO Product Review](README.md) · Part 4 of 5 · [← Previous](03-contextual-paywalls.md) · [Next →](05-timezone.md)

# 32. Data Minimization

For every field ask:

> Which AIVO feature requires this?

Justified examples:

```text
Age
→ plan/energy calculation

Height/Weight
→ body analytics

Activity
→ plan

Goal
→ plan

Training availability
→ schedule

Diet
→ recommendations

Allergy
→ safety
```

Avoid unnecessary collection such as:

```text
CCCD
full address
employer
contacts
precise GPS
phone
```

unless there is a real requirement.

Less unnecessary data means:

```text
↓ privacy risk
↓ breach impact
↓ compliance surface
```

---

# 33. Analytics & AI Privacy

Product analytics should contain behavioral events, not unnecessary sensitive content.

Good:

```text
workout_completed
food_scan_completed
weekly_report_viewed
```

Avoid:

```text
weight_73kg
peanut_allergy
medical_condition
full_coach_prompt
```

AI operational telemetry may contain:

```text
feature
task
model
policyVersion
attempt
tokens
cost
latency
status
failureReason
requestId
```

Default:

```text
NO PROMPT
NO ANSWER
```

in general `ai_usage` telemetry.

---

# 34. Health & AI Safety

Potentially safety-sensitive questions must pass a safety gate.

```text
USER
 ↓
SAFETY GATE
 ↓
 ├── NORMAL → COACH
 │
 └── SENSITIVE → SAFETY FLOW
```

Safety must never be paywalled.

Never produce:

```text
Upgrade to Pro for help
with an urgent health concern.
```

Potentially serious case:

```text
This may require medical attention.

AIVO isn't designed to diagnose symptoms
or replace professional medical care.

If symptoms are severe or urgent,
seek appropriate medical assistance.
```

Do not invent medical diagnoses.

---

# 35. Allergy Safety

AI food recognition is not an authoritative allergen detector.

```text
AI
↓
Candidate food
↓
Local resolution
↓
Deterministic allergy rules
↓
User confirmation
```

Communicate:

> AI food recognition may be incorrect. If you have food allergies, verify the ingredients.

Do not label food "safe" only because the Vision model failed to identify an allergen.

---

# 36. Privacy & Data Controls

Profile should provide:

```text
Privacy & Data

├── Your Data
├── Privacy Policy
├── Terms of Service
├── AI & Health Information
├── Subscription Terms
├── Export Data
├── Delete Account
└── Support
```

Deletion:

```text
Delete AIVO account?

This permanently removes your account
and associated personal information,
subject to information AIVO is legally
required to retain.

[ Keep account ]

[ Delete account ]
```

Backend deletion must implement actual deletion/anonymization/required retention.

Do not merely set:

```text
isDeleted = true
```

and retain everything indefinitely.

---

# 37. Data Retention

Never default to:

```text
Keep everything forever.
```

Define retention by category:

```text
Active account data
→ needed to operate AIVO

Deleted-account data
→ delete/anonymize where appropriate

Security/operational logs
→ limited defined retention

AI usage
→ metadata by default

Payment/accounting records
→ according to applicable legal requirements
```

---

# 38. Subscription Transparency

Before payment clearly show:

```text
Plan

Price

Billing frequency

Included functionality

Renewal behavior where applicable

Cancellation

Refund rules

When paid access ends
```

Avoid:

- hidden fees
- confusing checkout
- obstructive cancellation
- misleading renewal behavior
- dark patterns

Cancellation should be simple.

Cancellation reasons may be collected as feedback but must not block cancellation.

---

# 39. Security Baseline

Maintain:

```text
HTTPS

server-side authorization

userId-scoped queries

secure mobile token storage

HttpOnly web cookies

no provider secrets client-side

short-lived OAuth state

single-use exchange codes

rate limiting

OTP attempt limits

sanitized errors

sensitive data excluded from telemetry

request/correlation IDs

security logs

account deletion

backup/recovery
```

Security is part of legal/privacy design.

---

# 40. Technical Hardening Before Production

Preserve the existing deterministic-first architecture.

Prioritize:

```text
P0

Algorithm/config versioning

Plan revisions

UserDay/timezone abstraction

Idempotency for important mutations

Quota reservation state machine

Quota reservation TTL

Concurrency-safe mission generation

Concurrency-safe schedule generation

Atomic trial granting

Coach safety pipeline
```

Then:

```text
P1

Nutrition snapshots/provenance

Universal confidence model

Recovery explainability

Capability-based entitlements

Request/correlation IDs

AI policy versioning
```

Important invariant:

```text
same input snapshot
+
same algorithm version
=
same deterministic result
```

---

# 41. Plan Revisions

Do not mutate historical plans when user conditions change.

Use:

```text
Plan V1
↓
Goal / weight / activity changes
↓
Plan V2
↓
Further adaptation
↓
Plan V3
```

Persist:

```text
algorithmVersion
inputSnapshot
targetsSnapshot
effectiveFrom
reason
```

This preserves historical reports and explainability.

---

[AIVO Product Review](README.md) · Part 4 of 5 · [← Previous](03-contextual-paywalls.md) · [Next →](05-timezone.md)
