> [AIVO Legal, Privacy & Payment Compliance](README.md) · Part 3 of 5 · [← Previous](02-emergency-safety.md) · [Next →](04-payment-security.md)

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

[AIVO Legal, Privacy & Payment Compliance](README.md) · Part 3 of 5 · [← Previous](02-emergency-safety.md) · [Next →](04-payment-security.md)
