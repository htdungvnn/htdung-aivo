# Pricing, Subscription & Feature Limits — Implementation Notes

> Feature: Pricing, Subscription & Feature Limits
> Specification: [`docs/features/subscription/README.md`](README.md)
> Plan: [`docs/plans/2026-11-15-subscription.md`](../../plans/2026-11-15-subscription.md)
> Status: Implemented (Phase 1 / MVP)

This document records how the subscription feature was built, where the
implementation lives and every place where the implementation deviates from
the specification.

---

## 1. What was built

Phase 1 of the specification: the three plans with the Vietnam-first prices,
the 7-day Pro trial, the server-side resolution of the entitlements, the
usage metering with the atomic quota guards, the billing endpoints, the
subscription screens of the web and the mobile app, the localization and the
documentation.

### 1.1 The layers

```text
apps/mobile ─┐
              ├──> apps/api ──> D1
apps/web ────┘         │
                        └──> packages/types
                             packages/validation
                             packages/i18n
```

| Layer | Package | Responsibility |
| ----- | ------- | -------------- |
| Contracts | `packages/types/src/subscription.ts` | The shared shapes of the subscription. |
| Validation | `packages/validation/src/subscription.ts` | The shared request validation. |
| Catalogue | `apps/api/src/features/billing/billing.config.ts` | The plans, the prices and the entitlements. |
| Service | `apps/api/src/features/billing/billing.service.ts` | The resolution of the subscription, the trial and the usage. |
| Guard | `apps/api/src/features/billing/billing.guard.ts` | The entitlement check of a feature. |
| Persistence | `apps/api/src/db/repositories/subscription.repository.ts` | The subscription, the events and the usage counters. |
| API | `apps/api/src/features/billing/billing.routes.ts` | The endpoints of `/billing/*`. |
| Provider | `apps/api/src/features/billing/billing.provider.ts` | The abstraction of a payment provider. |
| Web | `apps/web/src/features/billing/*` | The subscription screen. |
| Mobile | `apps/mobile/src/features/billing/*` | The subscription screen. |
| Copy | `packages/i18n/src/dictionaries/subscription.ts` | The words of the subscription, in `vi` and `en`. |

### 1.2 The rule that shapes everything

**The client never decides a paid access.** The catalogue, the entitlements
and the usage come from the API on every request. A feature is guarded on the
server, where the limit is checked and consumed atomically. A button that the
UI hides is a convenience, never the protection: a modified client that calls
the endpoint directly receives the same answer as the official app. §45, §52,
§53.

The second rule follows from the first: **the history of a user is never
touched by a plan change.** An expired trial or a downgrade never deletes a
workout, a meal, a measurement or a report. §72, §76.

---

## 2. The catalogue

`apps/api/src/features/billing/billing.config.ts` holds the whole catalogue.
It is the single source of truth of a paid access: the entitlements and the
prices live here and nowhere else.

| Plan | Monthly | Annual | Price version |
| ---- | ------- | ------ | ------------- |
| FREE | 0 VND | 0 VND | `AIVO_FREE_V1` |
| PLUS | 79,000 VND | 790,000 VND | `AIVO_PLUS_V1` |
| PRO | 149,000 VND | 1,490,000 VND | `AIVO_PRO_V1` |

The annual price of a plan is the monthly price times ten, so the user pays
for approximately ten months and gets approximately two months for free
(§2).

The `priceVersion` of a plan is stored on the subscription row when the
subscriber agrees on it. A future price change therefore never rewrites the
price of an existing subscriber (§64).

### 2.1 The entitlement matrix

`AI_COACH` is three questions a day (UTC day) on every plan during the beta
(2026-11-18), because every user is on the trial. It used to be 10 a week on
Free, 200 and 1,000 a month on Plus and Pro.

| Feature | Free | Plus | Pro |
| ------- | ---- | ---- | --- |
| `AI_COACH` | 3 / day | 3 / day | 3 / day |
| `NUTRITION_SCAN` | 3 / week | 50 / month | 200 / month |
| `NUTRITION_REPORT` | disabled | 3 / day | 5 / day |
| `MEAL_RECOMMENDATION` | 3 / week | 100 / month | 500 / month |
| `MEAL_PLAN` | disabled | 4 / month | 20 / month |
| `MEAL_REPLACEMENT` | disabled | 20 / month | 100 / month |
| `AI_SCHEDULE` | 1 / week | 20 / month | 100 / month |
| `ADAPTIVE_SCHEDULE` | disabled | 20 / month | 100 / month |
| `ADVANCED_ANALYTICS` | disabled | enabled | enabled |
| `AI_WEEKLY_REPORT` | disabled | enabled | enabled |
| `HEALTH_AI` | 10 / week | 100 / month | 300 / month |
| `AI_EXPLANATION` | 5 / week | enabled | enabled |
| `HISTORY_DAYS` | 7 days | 365 days | full |

The matrix follows the specification of §29. Three features are worth a note:

- `MEAL_PLAN` and `MEAL_REPLACEMENT` are **disabled** on Free, not zero. A
  disabled feature is locked with `BILLING_FEATURE_LOCKED` (403); a feature
  with a limit answers `BILLING_QUOTA_EXCEEDED` (402). The two situations
  deserve different words in the UI.
- `AI_WEEKLY_REPORT` has no limit on Plus and Pro. One report a week does not
  need a user-facing usage limit (§21). The feature is not a meter: it
  decides the **depth** of the weekly report. The Free plan keeps a `BASIC`
  report and the paid plans read the `FULL` one. See
  `docs/features/weekly-report/implementation.md` §8.9.
- `HISTORY_DAYS` is a length, not a quota: it bounds how far back the
  analysis may look.
- `NUTRITION_REPORT` is the daily number of food photos the plan stores
  (decision of 2026-11-20). Free stores none — the photo is analysed and
  dropped, and the scan still works. The unit is reserved by the scan, so a
  user who used up the quota never pays for an analysis whose photo cannot
  be stored. See `docs/features/nutrition/implementation.md`.

### 2.2 The safety features

`HEALTH_AI` is never blocked by a plan limit. The emergency detection, the
safety warnings and the crisis routing work on every plan, whatever the quota
of the user is (§11, §50, §72). The safety paths of the coach and of the
recommendation service never call the guard.

---

## 3. The resolution of the subscription

`BillingService.getSubscription()` is the single place where the plan of a
user is decided.

```text
The subscription row
        ↓
Is the trial active?  ── no ──> the status of the row
        ↓ yes
The plan of the row
        ↓
The entitlements of the plan
```

The resolution is **dynamic**: the trial is not expired by a job, it is
evaluated at the moment of the request. A user whose trial ended five minutes
ago already falls back to Free on the next call, without a scheduler and
without a race between a job and a request. §5, §76.

The service returns the effective plan, the effective status and the
entitlements. The clients display them; they never recompute them.

---

## 4. The trial

### 4.1 The start

The trial starts on the completion of the onboarding, never at the
registration (§4). `OnboardingService.complete()` calls
`billingService.startTrial()` after the onboarding is stored.

```text
POST /onboarding/complete
        ↓
The onboarding is stored
        ↓
startTrial(userId)
        ↓
The subscription row becomes PRO / TRIALING
```

The trial is granted **once per user**: `startTrial()` returns the existing
subscription when the row already carries a `trialStartedAt`, and when the row
is a paid subscription (`ACTIVE` or `PAST_DUE`). A user who finishes the
onboarding again never gets a second trial (§6).

The trial needs no card and is never charged automatically (§6).

### 4.2 The expiration

When the trial ends, the resolution falls back to Free. The row keeps the
history of the trial, so the subscription screen can still show that the user
had a trial. The data of the user is never deleted (§7).

### 4.3 The state of the trial

`GET /billing/trial` returns the state of the trial of the user:

```json
{
  "trial": {
    "eligible": true,
    "active": false,
    "daysRemaining": null,
    "trialDays": 7
  }
}
```

---

## 5. The usage metering

### 5.1 The model

The usage is tracked separately from the subscription (§47). The
`feature_usage` table holds one counter per user, per feature and per window:

| Column | Meaning |
| ------ | ------- |
| `feature` | The feature that consumed the quota. |
| `window` | `WEEKLY` or `MONTHLY`. |
| `window_start` / `window_end` | The bounds of the window. |
| `used` | The number of operations the user consumed. |
| `reserved` | The number of operations that were reserved but not committed yet. |

The window is identified by its start, so the weekly quota of a feature and
the monthly quota of the same feature never share a counter.

### 5.2 The atomic consumption

The counter is consumed with a single conditional update:

```sql
UPDATE feature_usage
   SET reserved = reserved + 1
 WHERE user_id = ?
   AND feature = ?
   AND window_start = ?
   AND used + reserved < ?
```

The condition is part of the statement, so two concurrent requests can never
push the counter above the limit. The number of the rows the update touched
tells the caller whether the quota was available. §76.

The counter is created without a limit and is only incremented when the user
is still below the limit, so the first call of a window never races with the
creation of the row.

### 5.3 The reservation

For an expensive operation the usage is reserved before the work and
committed after it, so a failed provider request never consumes the quota of
the user (§54).

```text
Check the limit
      ↓
Reserve the usage      → reserved += 1
      ↓
Run the AI
      ↓
Success?  ── yes ──> Commit   → reserved -= 1, used += 1
      ↓ no
Release                → reserved -= 1
```

`FeatureGuard.run()` wraps this cycle: it reserves, it runs the operation and
it releases the reservation when the operation throws.

### 5.4 The reading

`GET /billing/usage` returns the counters of the user with the limit of the
plan and the remaining quota, so the UI can draw the bars of the usage
without calculating anything.

---

## 6. The feature guards

`FeatureGuard` is the single entry point of a paid feature.

```ts
const guard = new FeatureGuard(billingService);

await guard.require(userId, "AI_COACH");     // throws when it is locked
await guard.reserve(userId, "NUTRITION_SCAN"); // reserves one unit
await guard.run(userId, "NUTRITION_SCAN", async () => { ... });  // reserve, run, commit
const days = await guard.historyDays(userId); // the length of the history of the plan
```

| Method | Behavior |
| ------ | -------- |
| `require` | Throws `BILLING_FEATURE_LOCKED` when the feature is disabled. |
| `isEnabled` | Answers without throwing. |
| `historyDays` | The number of days the analysis may look back. |
| `reserve` | Reserves one unit of the quota, or throws `BILLING_QUOTA_EXCEEDED`. |
| `run` | Reserves, runs the operation and releases the reservation on a failure. |

### 6.1 The guarded features

| Feature | Guarded in |
| ------- | ---------- |
| `NUTRITION_SCAN` | `apps/api/src/features/nutrition/scan/food-scan.service.ts` |
| `MEAL_RECOMMENDATION` | `apps/api/src/features/nutrition/recommendation/recommendation.service.ts` |
| `MEAL_PLAN` | `apps/api/src/features/nutrition/planning/meal-plan.service.ts` |
| `MEAL_REPLACEMENT` | `apps/api/src/features/nutrition/planning/meal-plan.service.ts` |
| `AI_COACH` | `apps/api/src/features/coach/chat.service.ts` |
| `AI_SCHEDULE` | `apps/api/src/features/schedule/schedule.service.ts` |
| `AI_WEEKLY_REPORT` | `apps/api/src/features/weekly-report/weekly-report.service.ts` |
| `HISTORY_DAYS` | `apps/api/src/features/analysis/analysis.service.ts` |

The route layer stays thin: the guard lives in the service, so the service
remains the only place where a business rule is applied.

### 6.2 The graceful fallback

An optional AI enhancement never breaks the core of the app. When the quota
is exhausted or the feature is locked, the service falls back to the
deterministic output instead of failing the whole request:

- The weekly report keeps its deterministic summary and loses only the AI
  wording.
- The explanation of the AI coach falls back to the calculated insight.

The fallback is a product decision of the specification (§49): the user sees
a product limit, never an error banner for a secondary feature.

### 6.3 The bounded analysis

The analysis of a plan is bounded by the `HISTORY_DAYS` of the plan.
`AnalysisService.resolveRange()` clamps the requested range to the earliest
allowed date of the plan, so a Free user cannot read a year of history by
asking for a year. The clamp is applied on the server, never in the client.

---

## 7. The API

The endpoints of the billing feature. The plans and the trial are public; the
rest require a session.

| Method | Path | Auth | Purpose |
| ------ | ---- | ---- | ------- |
| GET | `/billing/plans` | public | The catalogue of the plans. |
| GET | `/billing/subscription` | session | The subscription and the effective entitlements. |
| GET | `/billing/entitlements` | session | The entitlements of the user. |
| GET | `/billing/usage` | session | The usage of the user. |
| GET | `/billing/trial` | session | The state of the trial. |
| POST | `/billing/checkout` | session | Starts the purchase of a plan. |
| POST | `/billing/portal` | session | Opens the portal of the subscriber. |
| POST | `/billing/cancel` | session | Cancels at the end of the paid period. |
| POST | `/billing/resume` | session | Resumes the subscription. |
| POST | `/billing/restore` | session | Restores the purchases of the user. |

The shapes of the requests and of the responses are validated with the shared
schemas of `packages/validation/src/subscription.ts`, so the web and the
mobile app are checked against the same contract.

### 7.1 The errors

The API always answers with `{ "error": { "code": "...", "message": "..." } }`.
The codes of the subscription feature are added to `ApiErrorCode`:

| Code | HTTP | Meaning |
| ---- | ---- | ------- |
| `BILLING_FEATURE_LOCKED` | 403 | The plan does not carry the feature. |
| `BILLING_QUOTA_EXCEEDED` | 402 | The quota of the window is exhausted. |
| `BILLING_PROVIDER_UNAVAILABLE` | 501 | No payment provider is configured yet. |
| `INVALID_REQUEST` | 400 | The request is not valid. |
| `BILLING_TRIAL_ALREADY_USED` | 409 | The user already used the trial. |
| `BILLING_NOTHING_TO_CANCEL` | 409 | There is no subscription to cancel. |
| `BILLING_SUBSCRIPTION_NOT_FOUND` | 404 | The subscription does not exist. |
| `BILLING_PLAN_NOT_FOUND` | 404 | The plan does not exist. |
| `BILLING_INTERNAL_ERROR` | 500 | An unexpected failure of the billing service. |

The two codes of the paywall are the important ones:
`BILLING_FEATURE_LOCKED` means the feature is not part of the plan, and
`BILLING_QUOTA_EXCEEDED` means the user has to wait for the window to reset
or to upgrade. The client builds the upgrade prompt from the two codes and
never from the message.

**Beta notice (2026-11-17).** AIVO is a beta. On both clients, choosing a
plan, managing the payment and restoring a purchase open the notice "Phiên
bản beta" (`subscription.beta.*`): a modal dialog on Web
(`apps/web/src/features/billing/beta-notice-dialog.tsx`, focus moved in and
given back, Escape closes). The Mobile screen no longer sells a plan at all
(see the deviations below). They no longer
call `POST /billing/checkout`, `/portal` or `/restore`. The endpoints are
unchanged and still answer `BILLING_PROVIDER_UNAVAILABLE`.

Both clients show the prompt through one component, `FeaturePaywall`
(`apps/web/src/features/billing/feature-paywall.tsx` and
`apps/mobile/src/features/billing/components/feature-paywall.tsx`), on every
metered screen: the coach chat (new and existing conversations), the food
scan, the meal recommendations (also inside the Meals destination) and the
meal plan.

The status codes are documented in the OpenAPI document of the API
(`apps/api/src/openapi/`), so a client can rely on them.

### 7.2 The payment provider

AIVO has no payment provider configured yet, so the purchase is not
possible. The `PaymentProviderAdapter` interface is the seam:

```ts
export interface PaymentProviderAdapter {
  readonly name: string;
  createCheckout(request: CheckoutRequest): Promise<CheckoutSession>;
  createPortal(request: { userId: string; now: string }): Promise<PortalSession>;
  restorePurchases(request: { userId: string; now: string }): Promise<{ restored: number }>;
}
```

The cancellation and the resume are not provider operations: they are local
state changes on the subscription row, so they work with or without a
provider.

`UnavailablePaymentProvider` is the implementation of the MVP. It answers
`BILLING_PROVIDER_UNAVAILABLE` with a 501, so the endpoints exist, are
validated and are documented, but a purchase never pretends to succeed. The
subscription of a user can therefore never be created by a fake payment. §42.

### 7.3 The webhooks

The webhook of the provider is not part of Phase 1. The table
`subscription_event` and the unique index on `(provider, provider_event_id)`
already make the processing idempotent when the endpoint is added (§76).

---

## 8. The database

The migration `apps/api/migrations/0010_aivo_billing.sql` creates three
tables.

### 8.1 `subscription`

One row per user. The unique index on `user_id` is what makes "one active
subscription per user" an invariant of the database and not only of the
service. The row holds the plan, the status, the billing interval, the
bounds of the trial, the bounds of the paid period, the flag
`cancel_at_period_end`, the `price_version` and the identifiers of the
provider.

### 8.2 `subscription_event`

The history of the subscription. The unique index on
`(provider, provider_event_id)` makes the processing of a webhook idempotent:
an event that was already recorded is never applied twice. §76.

### 8.3 `feature_usage`

The counters of the features. The unique index on
`(user_id, feature, window_start)` makes one counter per user, per feature
and per window.

---

## 9. The clients

### 9.1 The web

`apps/web/src/features/billing/` holds the client API, the view model and the
screen. The screen shows:

- the banner of the trial, with the remaining days;
- the comparison of the three plans, with the monthly and the annual price;
- the current plan and the usage bars of the features;
- the actions of the subscription: cancel, resume and restore.

The route is `/profile/subscription`. The profile links to it.

The price is formatted the way a Vietnamese price is read: a dot separates
the thousands and the currency follows the amount (`79.000đ`). The format is
in the view model, so the screen and its tests share it.

### 9.2 The mobile

`apps/mobile/src/features/billing/` holds the client API, the hook
`useSubscription()` and the screen. The route is
`/(tabs)/profile/subscription` and the profile links to it.

The hook follows the pattern of the other hooks of the app: the load is
started from an effect, the screen reads the state and never owns the
promise.

### 9.3 The navigation

`packages/navigation/src/routes.ts` holds the active route of the
subscription:

```ts
{ pattern: "/profile/subscription", destination: "profile", placeholder: false }
```

### 9.4 The copy

`packages/i18n/src/dictionaries/subscription.ts` holds the words of the
subscription in `vi` and `en`: the names of the plans, the prices, the usage,
the trial, the features, the actions and the errors.

---

## 10. The deviations from the specification

### 10.1 The cost dashboard is not implemented

The specification of §47 describes an `ai_usage` table with the tokens, the
neurons and the estimated cost of every call. The table itself exists — it is
created by `apps/api/migrations/0009_aivo_ai_usage.sql` and written by the AI
router — but the **cost dashboard** of §61 and the aggregation of §73 are not
part of the subscription.

The metering of the *features* is implemented, the metering of the *cost* of a
call is recorded but not surfaced. The dashboard needs the aggregated cost,
and it belongs to the AI routing feature rather than to the subscription.

### 10.2 The plan table is not in the database

The specification of §75 suggests a `subscription_plans` table. The
catalogue lives in the code of the API instead, in
`apps/api/src/features/billing/billing.config.ts`.

The catalogue is a constant of the product, not a mutable data set: a price
change is a code change that goes through a review and a deployment, which is
exactly what the `priceVersion` of a plan expects. The clients read the
catalogue from `GET /billing/plans`, so they still never hardcode a price.
§65.

### 10.3 The annual plans are not purchasable yet

The prices of the annual plans are in the catalogue and are shown on the
pricing screen, but the purchase is answered by the
`UnavailablePaymentProvider`, so no interval is actually charged. The
annual plans are part of the plan of Phase 2 (§74, item 14).

### 10.4 The trial notification flow is not implemented

The notifications of the days 0, 4 and 6 of §7 are a marketing automation.
They are not part of the request path of the subscription and they need a
notification channel that the repository does not have yet. The state the
notifications need — the day of the trial and the remaining days — is
available in `GET /billing/trial`.

### 10.5 The trial analytics are not implemented

The events of §58 (`trial_started`, `trial_converted`, ...) are not emitted
yet. They need the analytics pipeline of the product, which is independent of
the subscription.

### 10.6 The plan of a downgrade is not implemented

The subscription of a user always has one plan. A downgrade is therefore a
change of plan on the same row, which happens when the provider reports it.
The reservation of the next plan (§64, "grandfathering") is stored in
`price_version` and is ready for the provider events.

---

## 11. The tests

| Suite | Coverage |
| ----- | -------- |
| `apps/api/src/features/billing/billing.service.test.ts` | The resolution, the trial, the usage and the fallback. |
| `apps/api/src/features/billing/billing.routes.test.ts` | The endpoints, the validation and the status codes. |
| `apps/api/src/features/onboarding/onboarding.routes.test.ts` | The start of the trial on the completion of the onboarding. |
| `apps/web/src/features/billing/api.test.ts` | The client of the web app. |
| `packages/billing-content/src/index.test.ts` | The format of the price. |
| `apps/mobile/src/features/billing/api.test.ts` | The client of the mobile app. |

---

## 12. The verification

```bash
pnpm lint
pnpm check-types
pnpm test
pnpm build
```

The migration is applied locally with:

```bash
pnpm --filter api db:migrate:local
```

---

## 12a. SePay, the trial binding and the fixes (2026-11-19)

Plan: [`docs/plans/2026-11-19-sepay-billing.md`](../../plans/2026-11-19-sepay-billing.md).

### What changed

| Area | Where |
| ---- | ----- |
| SePay checkout (signed form) | `billing/sepay.ts`, `billing/billing.sepay.provider.ts` |
| IPN `POST /billing/webhooks/sepay` | `billing/billing.routes.ts`, `handleSePayIpn` |
| Activation of a paid order | `BillingService.activateOrder` |
| Trial binding | `billing/trial-claims.ts`, `BillingService.startTrial` |
| Schema | `migrations/0016_aivo_billing_payments.sql` (`billing_order`, `trial_claim`, rebuilt `subscription_event`) |
| Web | `apps/web/src/features/billing/{api,subscription-screen}.tsx` |
| Repository tests on real SQL | `test/fakes/sqlite-d1.ts`, `db/repositories/subscription.repository.test.ts` |

### Deviations from the specification

- **Prepaid, not recurring.** A purchase is one month or twelve months with
  no automatic renewal (`cancelAtPeriodEnd = true`). Buying the same plan
  again extends the period; buying another plan starts a new period now and
  the rest of the old one is not credited.
- **Web only.** The checkout refuses `IOS` and `ANDROID`: the stores require
  in-app purchase. The mobile apps read the plan bought on the web.
- **`AI_COACH` per plan.** Free 3, Plus 20, Pro 50 questions a day
  (it was 3 on every plan during the beta).
- **The trial is bound** to the account, the OAuth identities, the emails
  (case, `+tag` and Gmail dots ignored) and the phone numbers. AIVO collects
  no phone number yet; `startTrial(userId, { phones })` accepts one.
- **`GET /billing/trial` still answers `eligible: true`** for a user whose
  email was already used by another account; the trial is refused when it
  would start (`TRIAL_REFUSED` event).
- **`TRANSACTION_VOID`** (a refund) is recorded as an event and applied by
  an operator; the plan is not revoked automatically.
- **Migration `0010` was edited**: it indexed `subscription_event.provider`
  without creating the column. A fresh database could not be created with a
  strict SQLite, and on an existing one every event write failed with
  `no such column: provider`. `0016` rebuilds the table, so both a database
  created before and after the fix end with the same schema.

### Bugs fixed

- `saveEvent` wrote no `provider` and filtered on a missing column.
- `commitUsage` committed every reservation in flight (`used + reserved`),
  so a failing concurrent request still cost the user a unit. It now
  commits one unit.
- `startTrial` read then upserted, so two concurrent completions could both
  grant a trial and push its end. It is now one conditional statement.

---

## 13. The next phases

The remaining items of §74, in the order of the specification:

```text
1. The webhooks of the payment provider
2. The annual plans
3. The cost dashboard of the AI usage
4. The subscription analytics
5. The trial notification flow
```

The payment provider stays behind `PaymentProviderAdapter`, so adding a real
provider never changes the endpoints and never touches the clients.

## 12b. Conversion surfaces (2026-11-19)

- `GET /billing/plans` also answers `checkoutAvailable` (true when SePay is configured). The field is additive.
- The web subscription screen opens the beta notice without calling the checkout when `checkoutAvailable` is false. The mobile screen never sells a plan, so it does not read it.
- **Mobile sells nothing.** The mobile subscription screen has no "Chọn gói này", "Quản lý thanh toán" or "Khôi phục giao dịch" button. It compares the plans, shows the trial, the entitlements and the usage, and a note (`subscription.mobile.webNote`) sends the user to the AIVO web to upgrade. Cancel and resume appear only when `subscription.provider !== 'sepay'`; a prepaid SePay plan shows `subscription.payment.prepaid` with the end date. The client functions `startCheckout` (which sent the invalid channel `MOBILE`), `openPortal` and `restorePurchases` were removed. The beta alert on Mobile and its test (`beta-notice.test.ts`) were replaced by `no-mobile-purchase.test.ts`.
- The mission `RECORD_WEIGHT` leads to `/profile/personal` (the weight entry) on both clients.
- A trial chip ("Đang dùng thử AIVO Pro · còn N ngày", key `subscription.trial.chip`) sits on the Home screen of both clients and links to `/profile/subscription`. It is emphasized when two days or fewer are left, and a failed read renders nothing.

## Referral program (2026-11-20)

The rules are in the "Referral Program" section of `subscription.md`.

| Part | Path |
| --- | --- |
| Tables `referral_code` and `referral` | `apps/api/migrations/0018_aivo_referral.sql` |
| Repository | `apps/api/src/db/repositories/referral.repository.ts` |
| Service and rules | `apps/api/src/features/billing/referral.service.ts` |
| Routes | `GET /billing/referral`, `POST /billing/referral/redeem` in `apps/api/src/features/billing/billing.routes.ts` |
| Tests on real SQLite | `apps/api/src/features/billing/referral.service.test.ts` |
| Contract and schema | `ReferralSummary` in `packages/types/src/subscription.ts`, `referralRedeemSchema` in `packages/validation/src/subscription.ts` |
| Invite link | `inviteLink` in `packages/navigation/src/public-links.ts` |
| Copy | `packages/i18n/src/dictionaries/referral.ts` |
| Web | `apps/web/src/features/billing/referral-panel.tsx`, `referral-screen.tsx`, `referral-storage.ts`, `redeem-stored-referral.ts` |
| Mobile | `apps/mobile/src/features/billing/components/referral-panel.tsx`, `hooks/use-referral.ts` |

Notes:

- The redemption runs in one D1 batch. The row of `referral` is inserted first, and every update of `subscription` is conditioned on that row, so a repeated or concurrent redemption never grants the days twice. The limit of 30 rewards is read inside the same insert.
- Eligibility reads the first `TRIAL_STARTED` event of the user, not `trial_started_at`, because a referral may set `trial_started_at` on a user who never had a trial.
- A user without a trial who receives inviter days gets a `TRIALING` row on AIVO Pro. Its `trial_started_at` is set, which closes the trial for that account: an inviter is an existing user, so this matches "one trial per user".
- The web client keeps the code of `?ref=` in `localStorage` and redeems it right after `POST /onboarding/complete`. A refused code never blocks the onboarding and is forgotten after one attempt.
- The mobile app cannot read the code of a link opened before the install, so a friend on mobile types the code on the subscription screen.
- The program itself has an address of its own on both clients: `/profile/referral`. The Mobile app opens it from the subscription screen, and the Web app does the same with a link to `apps/web/app/(app)/profile/referral/page.tsx`.
- Deviation: `TrialState.trialDays` still reports the catalogue length (7). After a referral, `endsAt` and `daysRemaining` are the source of truth.
