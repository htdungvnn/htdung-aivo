> [AIVO Legal, Privacy & Payment Compliance](README.md) · Part 4 of 5 · [← Previous](03-payment-state-machine.md) · [Next →](05-cursor-agent-rules.md)

# 38. Payment Security

**Priority: P0**

Webhook:

```text
HTTPS only

signature/provider verification

server-side amount verification

idempotency

rate limiting

replay protection where supported

audit logging
```

Never expose provider secrets to:

```text
web client
mobile client
public environment variables
```

---

# 39. Authentication Security

AIVO authentication:

```text
Google OAuth

Facebook OAuth

Email OTP
```

Required:

```text
OTP expiration

OTP attempt limit

rate limiting

session expiration

refresh-token protection/rotation

logout/revocation

suspicious-login controls
```

Never retain plaintext OTP longer than necessary.

---

# 40. Authorization

Authorization MUST happen server-side.

Bad:

```text
Frontend hides premium feature.
```

Correct:

```text
API Request
    ↓
Authentication
    ↓
User
    ↓
Authorization
    ↓
Entitlement
    ↓
Premium Feature
```

---

# 41. Progress / Meal Photo Privacy

Images MUST use:

```text
private object storage

authorized/signed access

short-lived URLs

server-side authorization

retention rules

deletion support
```

Do NOT place health/progress images in public buckets.

---

# 42. Email

Separate:

## Transactional

```text
OTP
payment confirmation
invoice
subscription expiration
security alert
```

## Marketing

```text
promotion
newsletter
engagement campaign
```

Marketing MUST support applicable:

```text
consent
unsubscribe
preference management
```

Marketing consent MUST NOT be required for creating an AIVO account.

---

# 43. Analytics Privacy

Never send unnecessary sensitive health data through generic analytics.

Avoid:

```text
full AI prompts
health notes
meal photos
progress images
private conversations
precise sensitive medical information
```

Prefer:

```text
workout_completed

meal_logged

ai_analysis_requested

subscription_started
```

---

# 44. Third-Party Processor Registry

Create:

```text
docs/legal/THIRD_PARTY_PROCESSORS.md
```

Track:

```text
Provider
Purpose
Data processed
Data location
Retention
Contract/policy
Required/optional
```

Providers may include:

```text
Cloudflare
AI provider(s)
payOS
SePay
Apple
Google
Email provider
Analytics provider
Error monitoring provider
```

Actual provider configuration and contracts MUST be reviewed before production.

---

# 45. Admin Access

Admin functionality accessing:

```text
users
payments
refunds
subscriptions
health information
```

MUST use:

```text
RBAC
least privilege
strong authentication
audit logging
```

Suggested roles:

```text
SUPPORT

FINANCE

ADMIN

SUPER_ADMIN
```

Support agents SHOULD NOT automatically receive unrestricted health-data access.

---

# 46. Environment Separation

Separate:

```text
development

staging

production
```

Production user information MUST NOT be copied into development environments by default.

Prefer synthetic information for development/testing.

---

# 47. Security Incident Response

Create:

```text
docs/legal/SECURITY_INCIDENT_RESPONSE.md
```

Process:

```text
Detect
 ↓
Contain
 ↓
Assess
 ↓
Preserve evidence
 ↓
Determine affected systems/data
 ↓
Legal notification assessment
 ↓
Remediate
 ↓
Post-incident review
```

Personal-data incidents MUST be escalated according to the applicable incident process.

---

# 48. Feature Privacy Review

Any new feature involving:

```text
AI
health
camera
photos
microphone
location
payments
children
third-party integrations
```

MUST receive security/privacy review before production.

PR template:

```markdown
## Privacy / Legal Impact

- [ ] No new personal data
- [ ] New data documented
- [ ] Processing purpose defined
- [ ] Retention defined
- [ ] Consent reviewed
- [ ] AI processing reviewed
- [ ] Third-party processing reviewed
- [ ] Delete/export workflows reviewed
```

---

# 49. Required Settings UI

```text
Settings

├── Account
│   ├── Profile
│   ├── Security
│   └── Delete Account
│
├── Subscription
│   ├── Current Plan
│   ├── Billing Status
│   ├── Expiration
│   └── Payment History
│
├── Privacy
│   ├── Consent Management
│   ├── Export My Data
│   └── Delete My Data
│
└── Legal
    ├── Terms of Service
    ├── Privacy Policy
    ├── Subscription Terms
    ├── Refund Policy
    └── AI & Health Disclaimer
```

---

# 50. Repository Structure

```text
docs/
└── legal/
    ├── LEGAL_COMPLIANCE.md
    ├── PRIVACY_POLICY.md
    ├── TERMS_OF_SERVICE.md
    ├── SUBSCRIPTION_TERMS.md
    ├── REFUND_POLICY.md
    ├── AI_HEALTH_DISCLAIMER.md
    ├── DATA_RETENTION.md
    ├── THIRD_PARTY_PROCESSORS.md
    └── SECURITY_INCIDENT_RESPONSE.md
```

Implementation:

```text
packages/

├── auth/
├── payments/
├── subscription/
├── entitlement/
├── privacy/
├── consent/
├── ai-safety/
└── audit/
```

---

[AIVO Legal, Privacy & Payment Compliance](README.md) · Part 4 of 5 · [← Previous](03-payment-state-machine.md) · [Next →](05-cursor-agent-rules.md)
