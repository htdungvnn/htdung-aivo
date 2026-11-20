# AIVO Legal, Privacy & Payment Compliance

> Status: Basic documents published (2026-11-20); consent records and lawyer review pending
> Market: Vietnam
> Product: AIVO - AI Wellness & Fitness Platform
> Applies to: Web, iOS, Android, API, AI services
> Priority: P0 requirements MUST be completed before paid launch.

---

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

# 14. Emergency Safety

AI safety layer SHOULD detect potentially serious situations such as:

```text
medical emergency indicators
dangerous symptoms
self-harm risk
severe adverse workout events
```

AIVO MUST NOT attempt to independently diagnose or manage emergencies.

Where appropriate, advise the user to seek qualified or emergency assistance.

---

# 15. Sensitive Logging

**Priority: P0**

Never log:

```text
full health profiles
progress photos
private photos
OTP
access tokens
refresh tokens
payment credentials
full AI health prompts
full private AI conversations
```

Bad:

```ts
console.log(userHealthProfile);
console.log(aiRequest);
```

Use operational metadata:

```json
{
  "userId": "usr_xxx",
  "requestId": "req_xxx",
  "operation": "nutrition_analysis",
  "model": "selected-model",
  "status": "success"
}
```

---

# 16. Encryption & Secrets

**Priority: P0**

Transport:

```text
HTTPS/TLS only
```

Sensitive information SHOULD use appropriate protection/encryption at rest.

Secrets MUST NOT be committed to Git.

Never commit:

```text
API keys
payment secrets
webhook secrets
database credentials
AI provider keys
OAuth secrets
```

Use Cloudflare secrets or the selected production secrets-management mechanism.

---

# 17. Account Deletion

**Priority: P0**

Implement:

```text
Settings
   ↓
Account
   ↓
Delete Account
```

Flow:

```text
Request deletion
      ↓
Explain consequences
      ↓
Re-authenticate
      ↓
Confirm
      ↓
Schedule deletion
      ↓
Revoke sessions
      ↓
Delete/anonymize eligible user data
```

Deletion MUST cover applicable data across AIVO services.

Financial/accounting information requiring legitimate retention MUST be handled independently from general wellness information.

---

# 18. Data Export

**Priority: P1**

Implement:

```text
Settings
   ↓
Privacy
   ↓
Export My Data
```

Possible export:

```text
profile
measurements
nutrition
workouts
progress
AI history
subscription records
```

Prefer portable formats:

```text
JSON
CSV
```

---

# 19. Data Retention

Create centralized retention rules.

```ts
RetentionPolicy {
  dataType
  retentionPeriod
  deletionStrategy
}
```

Do NOT implement:

```text
Everything → retain forever
```

Consider different requirements for:

```text
health data
AI history
photos
security logs
payment records
accounting/invoice records
```

---

# 20. Web Payment Architecture

Preferred web architecture:

```text
Customer
    ↓
AIVO Checkout
    ↓
payOS / VietQR
    ↓
AIVO Business Bank Account
    ↓
Payment Event
    ↓
AIVO Backend
    ↓
Payment Verification
    ↓
Subscription
    ↓
Entitlement
```

Alternative provider:

```text
SePay / VietQR
```

Payment providers MUST NOT become the AIVO subscription source of truth.

---

# 21. Provider Abstraction

Use:

```ts
type PaymentProvider = "PAYOS" | "SEPAY" | "APPLE" | "GOOGLE";
```

Subscription logic MUST NOT depend directly on payOS.

Bad:

```text
User
 ↓
payOSSubscription
 ↓
Premium
```

Correct:

```text
Payment Provider
      ↓
Payment
      ↓
Subscription
      ↓
Entitlement
```

---

# 22. Platform Payment Architecture

Target architecture:

```text
                      AIVO Account
                           │
                    Entitlement API
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
       Web                iOS              Android
        │                  │                  │
 payOS / VietQR        Apple IAP        Google Billing
        │                  │                  │
        └──────────────────┼──────────────────┘
                           ↓
                       Backend
                           ↓
                 ┌─────────┼─────────┐
                 ↓         ↓         ↓
               Order    Payment  Subscription
                                     ↓
                                Entitlement
```

Do NOT hard-code mobile payment flows designed to bypass applicable App Store or Google Play billing requirements.

Store policies MUST be reviewed again before release because platform rules can change.

---

# 23. VietQR Subscription

Initial VietQR implementation SHOULD use manual renewal.

Example:

```text
AIVO Premium

99,000 VND
30 days

No automatic renewal.
```

Flow:

```text
Create Order
     ↓
Generate payment reference
     ↓
Generate VietQR
     ↓
Customer transfers
     ↓
Provider webhook/event
     ↓
Verify payment
     ↓
Order = PAID
     ↓
Subscription = ACTIVE
     ↓
Grant entitlement
```

---

# 24. Never Trust Client Payment State

Frontend MUST NOT activate Premium.

Bad:

```ts
if (paymentPage.success) {
  user.premium = true;
}
```

Required:

```text
Payment Provider
       ↓
Backend Webhook
       ↓
Verify authenticity
       ↓
Verify Order
       ↓
Verify Amount
       ↓
Verify Transaction
       ↓
Payment = PAID
       ↓
Subscription = ACTIVE
       ↓
Grant Entitlements
```

---

# 25. Payment Idempotency

**Priority: P0**

Every provider transaction MUST have a unique identifier.

Store:

```text
provider
providerTransactionId
orderId
amount
currency
status
paidAt
```

Unique constraint:

```text
(provider, providerTransactionId)
```

Duplicate webhook MUST NOT:

```text
activate Premium twice
extend expiration twice
create duplicate payments
generate duplicate invoices
```

---

# 26. Payment Verification

Before granting Premium verify applicable fields:

```text
orderId
expected amount
received amount
currency
transaction ID
payment status
destination/provider information
```

Never trust payment description alone.

---

# 27. Payment State Machine

Use:

```text
PENDING
    ↓
PROCESSING
    ↓
PAID
```

Error/refund states:

```text
FAILED
EXPIRED
REVIEW_REQUIRED
REFUND_PENDING
REFUNDED
```

Avoid:

```ts
isPaid: boolean;
```

---

# 28. Order Model

```ts
Order {
  id
  userId

  planId

  amount
  currency

  paymentProvider

  status

  createdAt
  expiresAt

  paidAt?
}
```

---

# 29. Payment Model

```ts
Payment {
  id

  orderId
  userId

  provider
  providerTransactionId

  amount
  currency

  status

  receivedAt
  verifiedAt

  createdAt
}
```

---

# 30. Subscription Model

```ts
Subscription {
  id

  userId
  planId

  status

  startedAt

  currentPeriodStart
  currentPeriodEnd

  source

  cancelAtPeriodEnd

  createdAt
  updatedAt
}
```

Status:

```text
ACTIVE
EXPIRED
CANCELLED
PAST_DUE
REFUNDED
```

---

# 31. Entitlement Model

Premium access MUST be controlled by backend entitlement.

```ts
Entitlement {
  userId

  feature

  grantedAt
  expiresAt

  source
}
```

Examples:

```text
AI_COACH_PREMIUM
ADVANCED_ANALYSIS
AI_NUTRITION
AI_WORKOUT_PLAN
WEEKLY_AI_REPORT
PREMIUM_DASHBOARD
```

Every protected API SHOULD perform entitlement validation.

---

# 32. Checkout Transparency

Before payment show:

```text
Plan
Price
Currency
Access period
Renewal behavior
Refund Policy
Subscription Terms
Privacy Policy
```

Example:

```text
AIVO Premium

99,000 VND
30 days

Includes:

✓ AI Coach
✓ Nutrition AI
✓ Workout Planning
✓ Advanced Analytics
✓ Weekly AI Report

Renewal:
Manual

This payment will NOT automatically renew.

Payment:
VietQR

[Continue to payment]

By continuing you agree to:

Terms of Service
Subscription Terms
Refund Policy

Personal information is handled according
to the AIVO Privacy Policy.
```

---

# 33. Refund System

Create:

```ts
RefundRequest {
  id

  userId
  orderId
  paymentId

  reason
  status

  requestedAt
  resolvedAt?
}
```

Statuses:

```text
REQUESTED
UNDER_REVIEW
APPROVED
REJECTED
REFUNDED
```

Cover:

```text
duplicate payment
wrong amount
activation failure
service failure
fraud
other
```

---

# 34. Electronic Invoice

Payment and invoice MUST remain separate domains.

```text
Payment
   ↓
Confirmed
   ↓
Invoice Job
   ↓
Electronic Invoice Provider
   ↓
Invoice
```

Model:

```ts
Invoice {
  id

  userId
  orderId
  paymentId

  invoiceNumber

  status

  issuedAt
}
```

Invoice provider MUST be replaceable.

---

# 35. Financial Audit Trail

Never silently overwrite financial history.

Generate events:

```text
ORDER_CREATED

PAYMENT_RECEIVED

PAYMENT_VERIFIED

SUBSCRIPTION_ACTIVATED

INVOICE_ISSUED

REFUND_REQUESTED

REFUND_APPROVED

REFUND_COMPLETED

SUBSCRIPTION_REVOKED
```

Store:

```text
timestamp
eventType
entityId
actor
requestId
```

---

# 36. Payment Reconciliation

Create scheduled reconciliation.

```text
Provider / Bank transactions
              ↓
         Payments
              ↓
           Orders
              ↓
      Subscriptions
              ↓
          Invoices
```

Detect:

```text
payment_without_order

order_without_payment

amount_mismatch

duplicate_payment

paid_without_subscription

payment_without_invoice

refund_mismatch
```

Generate internal alerts.

---

# 37. Revenue Integrity

AIVO MUST NOT implement systems designed to hide business revenue.

Production payments SHOULD be auditable:

```text
Customer
    ↓
Payment Provider / Bank
    ↓
AIVO Business Account
    ↓
Accounting Records
    ↓
Invoice / Tax Process
```

Optimization objective:

```text
Minimize legally:
- payment fees
- AI costs
- infrastructure costs
- operating costs

Maximize:
- gross margin
- legitimate deductible business expenses
- after-tax profit
```

NOT:

```text
hide revenue
use personal accounts to conceal business income
avoid required reporting
```

---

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
