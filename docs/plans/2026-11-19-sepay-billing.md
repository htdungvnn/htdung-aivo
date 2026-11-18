# SePay payments, trial binding and billing fixes

> Date: 2026-11-19 · Specification: `docs/features/subscription.md`
> Decisions of the owner (2026-11-19):
> 1. The payment gateway is SePay (https://sepay.vn). The environment is
>    prepared; the owner fills in the credentials later.
> 2. `AI_COACH`: FREE 3 / PLUS 20 / PRO 50 questions a day.
> 3. The trial is bound to the email, the phone number and the account.
> 4. Push notifications: accepted, scheduled after this plan.

## 1. Billing correctness (P0, found in the review)

| Bug | Fix |
| --- | --- |
| `subscription_event` has no `provider` column, but `saveEvent` filters on it: every event write throws `no such column: provider` on D1 (trial start, cancel, resume). Confirmed with `sqlite3` against `0010`. | Migration `0016` adds the column and rebuilds the unique index. `saveEvent` writes `provider`. |
| `commitUsage` sets `used = used + reserved, reserved = 0`: it commits the reservations of other requests in flight, and their release no longer gives a unit back. | Commit one unit: `used = used + 1, reserved = MAX(0, reserved - 1)`. The memory fake follows. |
| `startTrial` reads then upserts: two concurrent completions both pass the check. | `startTrialOnce` is a single conditional statement; the event is written only when the trial was granted. |

## 2. Trial binding

A trial is granted once per **account**, per **email** and per **phone**.

- New table `trial_claim (claim_key PK, kind, user_id, created_at)`.
- The key is `HMAC(AUTH_SESSION_SECRET, kind:normalized)`: the raw email or
  phone is never stored a second time.
- Kinds: `ACCOUNT` (user id), `IDENTITY` (OAuth provider + provider user id,
  which covers a Facebook account without an email), `EMAIL` (lower case,
  `+tag` removed, dots removed for Gmail), `PHONE` (Vietnamese numbers
  normalized to `+84…`).
- A claim key already owned by another user makes the user ineligible; the
  trial is simply not started (no error, the onboarding still completes).
- **Assumption:** AIVO does not collect a phone number today. The service
  accepts one and the claim works as soon as a phone is provided; collecting
  it is a product decision left to the owner.

## 3. SePay checkout (web only)

- `SePayPaymentProvider` implements `PaymentProviderAdapter`.
- `POST /billing/checkout` creates a `billing_order` (`PENDING`) and returns
  the signed form `{ action, method: "POST", fields }`. The browser submits
  it to `https://pay(-sandbox).sepay.vn/v1/checkout/init`.
- Signature: HMAC-SHA256 of `field=value` joined by `,` over the signed
  fields in form order, base64 (same as the official SDK).
- The purchase is **prepaid**: one month or twelve months, no automatic
  renewal. A new purchase of the same plan extends the period.
- `IOS` / `ANDROID` channels answer `BILLING_PROVIDER_UNAVAILABLE`: the
  stores require in-app purchase for a digital subscription.
- No credentials → the provider stays `UnavailablePaymentProvider` (501).

## 4. SePay IPN

- `POST /billing/webhooks/sepay`, authenticated by `X-Secret-Key`
  (constant-time comparison with `SEPAY_IPN_SECRET_KEY`).
- `ORDER_PAID`: the order is found by `order_invoice_number`, the amount
  must equal the stored amount, the order moves `PENDING → PAID` with a
  conditional update, then the subscription is extended. The invoice of the
  last applied order is stored in `provider_subscription_id`, so a retry
  never extends twice.
- Unknown order, wrong amount, other notification → `200` (acknowledged,
  never applied) and a recorded event when a user is known.

## 5. Configuration

| Binding | Kind | Purpose |
| --- | --- | --- |
| `SEPAY_MERCHANT_ID` | var | Merchant id of the gateway |
| `SEPAY_SECRET_KEY` | secret | Signs the checkout form |
| `SEPAY_IPN_SECRET_KEY` | secret | Authenticates the IPN |
| `SEPAY_ENV` | var | `sandbox` (default) or `production` |
| `BILLING_RETURN_URL` | var | Web page SePay returns to (`?payment=success|error|cancel`) |

## 6. Out of scope (next plans)

- In-app purchase on iOS / Android.
- `TRANSACTION_VOID` refunds (recorded, applied manually).
- Push notifications.
- Dashboard / analysis query optimization.

## 7. Verification

`pnpm --filter api test`, `pnpm --filter api check-types`,
`pnpm --filter api lint`, the web checks, `sqlite3` on the migrations.
