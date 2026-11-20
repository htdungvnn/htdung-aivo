> [AIVO Legal, Privacy & Payment Compliance](README.md) · Part 1 of 5 · [Next →](02-emergency-safety.md)

# 1. Purpose

This document defines the legal, privacy, payment, subscription, health-data, AI-safety, and security requirements for AIVO.

Goals:

- Protect users and personal data.
- Handle health-related data safely.
- Prevent AIVO from acting as a medical provider.
- Handle subscriptions transparently.
- Keep revenue auditable.
- Support electronic invoices.
- Follow Apple App Store and Google Play payment requirements.
- Allow users to control and delete their data.
- Minimize payment costs legally.
- Keep payment logic independent from payment providers.

This document is an **engineering requirement**, not only legal documentation.

---

# 2. Product Legal Positioning

AIVO MUST be positioned as:

> AI-powered wellness, nutrition and fitness platform.

AIVO MUST NOT represent itself as:

- Medical provider
- Doctor
- Diagnostic system
- Treatment provider
- Replacement for professional medical advice

AIVO provides wellness, fitness and nutrition information and recommendations.

---

# 3. Business Entity

**Priority: P0**

Before enabling production payments, AIVO MUST operate under an appropriate registered business entity.

Recommended:

```text
AIVO Legal Entity
        │
        ├── Business Bank Account
        ├── Tax / Accounting
        ├── Electronic Invoice
        └── Payment Providers
```

Production revenue MUST NOT rely on unrelated personal bank accounts as the long-term payment architecture.

All AIVO production revenue SHOULD be auditable.

---

# 4. Required Legal Documents

**Priority: P0**

Create:

```text
/legal/terms
/legal/privacy
/legal/subscription
/legal/refund
/legal/ai-disclaimer
```

Documents:

- Terms of Service
- Privacy Policy
- Subscription Terms
- Refund Policy
- AI & Health Disclaimer

Every document MUST have:

```text
version
effectiveAt
lastUpdatedAt
```

Example:

```json
{
  "version": "2026.11",
  "effectiveAt": "2026-11-15"
}
```

Legal documents MUST:

- be available without authentication;
- be visible before payment where applicable;
- remain accessible from Settings.

---

# 5. User Consent

**Priority: P0**

AIVO MUST record applicable user consent.

```ts
UserConsent {
  id
  userId

  type
  version

  acceptedAt
  withdrawnAt?
}
```

Consent types:

```text
TERMS_OF_SERVICE
PRIVACY_POLICY
HEALTH_DATA_PROCESSING
AI_DATA_PROCESSING
MARKETING_EMAIL
```

Optional consent MUST NOT be bundled unnecessarily with mandatory service consent.

Good:

```text
[x] I agree to Terms of Service

[x] I acknowledge the Privacy Policy

[x] Allow AIVO to process health and fitness
    information required for personalization

[ ] Receive product updates and marketing
```

Avoid:

```text
[x] Accept everything
```

---

# 6. Sensitive Health Data

**Priority: P0 / CRITICAL**

AIVO may process:

```text
age
gender
height
weight
BMI
body measurements

fitness goals
nutrition
meal history

exercise history
workout performance

progress data
progress photos

sleep
recovery data

health-related information

AI conversations
AI wellness recommendations
```

Health-related information MUST be treated as sensitive by design.

Required:

```text
Explicit processing purpose
        ↓
Applicable user consent
        ↓
Secure storage
        ↓
Restricted access
        ↓
Defined retention
        ↓
Deletion
```

---

# 7. Data Minimization

AIVO MUST NOT collect information simply because it may become useful later.

Each sensitive field MUST have:

```text
purpose
processing reason
retention
deletion strategy
```

Example:

```text
Field:
weight

Purpose:
- progress tracking
- calorie estimation
- workout personalization
- nutrition personalization

Retention:
defined by AIVO retention policy

Deletion:
included in account/data deletion workflow
```

Avoid requesting all available Apple Health / Health Connect data by default.

Only request information required by enabled AIVO features.

---

# 8. Health Consent

Before processing applicable sensitive health data:

```text
Explain purpose
      ↓
Request consent
      ↓
Record consent
      ↓
Process data
```

Optional processing MUST NOT use pre-selected consent.

Users MUST have appropriate mechanisms to withdraw optional consent.

---

# 9. AI Gateway

**Priority: P0**

Application features SHOULD NOT directly call external AI providers.

Use:

```text
AIVO Feature
     ↓
AIVO API
     ↓
AI Gateway
     ↓
Data Minimization
     ↓
Safety Guardrails
     ↓
Model Router
     ↓
AI Provider
```

AI Gateway responsibilities:

```text
model selection
cost control
rate limiting
data minimization
PII/sensitive-data controls
medical safety
prompt management
provider abstraction
safe logging
audit events
```

---

# 10. AI Data Processing

Only send information required to satisfy the specific AI request.

Bad:

```text
User asks:

"Recommend dinner."

Send:

entire user profile
all historical workouts
all conversations
all photos
all measurements
```

Better:

```text
goal
diet preference
remaining daily calories
relevant allergies/restrictions
budget
available time
```

---

# 11. AI Training

AIVO user health information MUST NOT automatically be reused for unrelated AI model training.

If AIVO introduces optional model improvement:

```text
Help improve AIVO

[ ] Allow AIVO to use eligible data
    for AI improvement
```

This SHOULD be separate from consent required to provide the core service.

---

# 12. AI Medical Safety

**Priority: P0 / CRITICAL**

AIVO MUST NOT claim medical certainty.

Disallowed:

```text
"You have diabetes."

"You have heart disease."

"You definitely have condition X."

"Stop taking medication."

"Take 20mg of X."

"You don't need to see a doctor."
```

Safer wellness-oriented responses:

```text
"Your recorded activity is below your weekly target."

"Your calorie intake is currently above your configured target."

"Your recent recovery information may support choosing
a lighter workout today."
```

---

# 13. AI Health Disclaimer

Display during onboarding and inside relevant AI functionality.

Example:

```text
AIVO provides general wellness, fitness and nutrition
information.

AIVO does not provide medical diagnosis and is not
a substitute for qualified medical professionals.
```

Disclaimer MUST NOT replace actual AI safety controls.

---

[AIVO Legal, Privacy & Payment Compliance](README.md) · Part 1 of 5 · [Next →](02-emergency-safety.md)
