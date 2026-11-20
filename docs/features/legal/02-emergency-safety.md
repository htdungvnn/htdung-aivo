> [AIVO Legal, Privacy & Payment Compliance](README.md) · Part 2 of 5 · [← Previous](01-purpose.md) · [Next →](03-payment-state-machine.md)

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

[AIVO Legal, Privacy & Payment Compliance](README.md) · Part 2 of 5 · [← Previous](01-purpose.md) · [Next →](03-payment-state-machine.md)
