> [AIVO Legal, Privacy & Payment Compliance](README.md) · Part 5 of 5 · [← Previous](04-payment-security.md)

# 51. Cursor / Agent Rules

## Payment

NEVER:

```text
activate Premium from client

trust payment redirect

trust amount from frontend

process webhook twice

hard-code payment provider into subscription logic
```

ALWAYS:

```text
verify payment server-side

verify amount

verify order

use idempotency

store provider transaction ID

generate audit events

grant entitlement server-side
```

## Privacy

NEVER:

```text
log sensitive health data

make health/progress images public

send entire user profile to AI unnecessarily

use production health data for development
```

ALWAYS:

```text
minimize AI context

support deletion

support applicable consent withdrawal

use private storage

use server-side authorization
```

## AI

NEVER:

```text
diagnose disease

prescribe medication

claim medical certainty

present AIVO as a doctor
```

ALWAYS:

```text
stay within wellness/fitness scope

apply AI safety guardrails

handle dangerous situations appropriately

display appropriate health disclaimer
```

---

# 52. P0 Launch Gate

## Business

- [ ] Legal entity selected/registered
- [ ] Business bank account
- [ ] Accounting process
- [ ] Tax process reviewed
- [ ] Electronic invoice process
- [ ] Vietnam e-commerce obligations reviewed

## Legal

- [ ] Terms of Service
- [ ] Privacy Policy
- [ ] Subscription Terms
- [ ] Refund Policy
- [ ] AI & Health Disclaimer

## Privacy

- [ ] Health-data processing flow reviewed
- [ ] Consent records
- [ ] Consent withdrawal
- [ ] Delete Account
- [ ] Delete eligible user data
- [ ] Data retention policy
- [ ] Third-party processor registry

## AI

- [ ] AI Gateway
- [ ] Data minimization
- [ ] Medical safety guardrails
- [ ] Emergency safety handling
- [ ] AI disclaimer
- [ ] Sensitive data excluded from normal logs

## Payment

- [ ] Business payment account
- [ ] payOS/VietQR integration
- [ ] Server-side webhook validation
- [ ] Idempotency
- [ ] Amount verification
- [ ] Payment state machine
- [ ] Refund workflow
- [ ] Reconciliation
- [ ] Audit trail

## Subscription

- [ ] Subscription service
- [ ] Entitlement service
- [ ] Expiration handling
- [ ] Payment provider abstraction
- [ ] Payment history
- [ ] Manual renewal clearly displayed

## iOS

- [ ] Current Apple billing requirements reviewed
- [ ] Store-compliant purchase flow
- [ ] Restore purchases where required
- [ ] Server-side purchase validation

## Android

- [ ] Current Google Play billing requirements reviewed
- [ ] Store-compliant purchase flow
- [ ] Purchase restoration/reconciliation
- [ ] Server-side purchase validation

## Security

- [ ] HTTPS only
- [ ] Secrets secured
- [ ] Auth rate limiting
- [ ] OTP limits
- [ ] RBAC
- [ ] Webhook protection
- [ ] Private image storage
- [ ] Audit logs
- [ ] Incident response

---

# 53. Release Protection

Default production configuration:

```env
PAID_FEATURES_ENABLED=false
```

Only enable following launch/compliance review:

```env
PAID_FEATURES_ENABLED=true
```

If payment configuration is invalid or missing:

```text
DO NOT expose checkout
DO NOT accept payment
DO NOT enable paid features
```

---

# 54. Engineering Priority

```text
P0
│
├── Legal pages
├── Consent
├── Privacy controls
├── Delete account
├── AI safety
├── AI data minimization
├── Payment domain
├── payOS / VietQR
├── Subscription
├── Entitlement
├── Invoice
├── Refund
├── Audit logs
└── Reconciliation

P1
│
├── Data export
├── Advanced consent management
├── Apple billing
├── Google billing
└── Admin compliance tools

P2
│
├── Multiple payment providers
├── International payments
└── Automated compliance monitoring
```

---

# 55. Definition of Done

AIVO paid launch is ready only when:

```text
User
 ↓
understands what AIVO provides
 ↓
understands relevant data processing
 ↓
provides applicable consent
 ↓
can purchase transparently
 ↓
payment is verified server-side
 ↓
revenue can be reconciled
 ↓
invoice/accounting process is available
 ↓
subscription is activated server-side
 ↓
AI remains within wellness safety boundaries
 ↓
user can control/delete eligible personal data
 ↓
all critical actions are auditable
```

---

# 56. Final Rule

Legal compliance MUST be part of AIVO architecture.

It MUST NOT be treated as documentation added after development.

Before accepting real production payments, obtain a Vietnam-specific legal/tax review covering:

1. Business entity.
2. Registered business activities.
3. Tax treatment.
4. Electronic invoices.
5. E-commerce requirements.
6. Consumer protection.
7. Personal-data processing.
8. Sensitive health-data processing.
9. Cross-border AI/data processing.
10. Terms and Privacy Policy.
11. AI wellness vs medical-service boundaries.
12. Apple App Store billing requirements.
13. Google Play billing requirements.

Any requirement identified as applicable to AIVO becomes a P0 production requirement.

---

[AIVO Legal, Privacy & Payment Compliance](README.md) · Part 5 of 5 · [← Previous](04-payment-security.md)
