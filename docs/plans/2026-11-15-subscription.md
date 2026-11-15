# Subscription & Feature Limits Implementation Plan

**Goal:** Implement the AIVO Pricing, Subscription & Feature Limits specification
of `docs/features/subscription.md`: the three plans, the 7-day Pro trial that
starts after the onboarding, the server-side entitlement resolution, the
atomic usage metering, the `/billing` endpoints, the feature guards on the
paid AI features, and the upgrade screens of the two clients.

**Architecture:** The API is the only authority of a paid access. The
subscription lives in D1, the entitlement is resolved from the plan catalogue
of the server on every request, and the quota is consumed by an atomic
counter. The clients never decide whether a feature is available: they read
the entitlements of the API and render the paywall it describes. The payment
provider is behind an adapter, and no provider is configured in the MVP, so
the checkout endpoints answer with a clear "not available yet" instead of
pretending to charge a card.

**Tech Stack:** Hono 4 + Cloudflare Workers + D1 + Zod 4 + Vitest (API);
Next.js (Web); Expo 58 + expo-router (Mobile); `@aivo/types`,
`@aivo/validation`, `@aivo/i18n`, `@aivo/navigation`.

**Spec:** `docs/features/subscription.md`

---

## Global Constraints

- Paid access is controlled by server-side entitlements, never by the
  visibility of a button. §45, §52, §76.
- The entitlement is resolved on the server on every guarded request. A client
  that lies about its plan gets nothing.
- The quota is consumed atomically: two concurrent requests never exceed the
  limit. §54, §76.
- An expensive operation reserves the quota before it runs and releases it
  when it fails, so a failed provider call never costs the user a unit. §54.
- The trial starts after the onboarding is completed, once per user, without a
  card. It falls back to `FREE` when it expires, and it never deletes a
  single measurement. §4, §6, §7, §72.
- Health safety is never paywalled: the safety features are enabled on every
  plan and are never metered. §11, §28, §50, §76.
- A downgrade never deletes the history of the user. §72, §76.
- The prices live in the plan catalogue of the server, with a `priceVersion`,
  and the clients read them from `GET /billing/plans`. §64, §65.
- The quota windows are owned by the server: a week starts on a Monday and a
  month is a calendar month. §29.

---

## Review Focus

1. A user who completes the onboarding gets Pro for seven days, and the trial
   is never granted twice.
2. A user who runs out of quota is refused by the API with an upgrade code,
   even when the client sends the request anyway.
3. A failed AI call does not consume the quota of the user.
4. The history of the user survives an expired trial and a downgrade.
5. The safety features keep working on the Free plan.

---

## Task 1: Shared Contracts (`packages/types`)

**Files:**
- Create: `packages/types/src/subscription.ts`
- Modify: `packages/types/src/index.ts`

**Interfaces:**
- Produces: `SubscriptionPlan`, `SubscriptionStatus`,
  `SubscriptionBillingInterval`, `SubscriptionFeature`, `QuotaWindow`,
  `Entitlement`, `Subscription`, `PlanPricing`, `PlanListResponse`,
  `SubscriptionResponse`, `EntitlementsResponse`, `FeatureUsage`,
  `UsageResponse`, `TrialState`, `SubscriptionErrorCode`.

## Task 2: Shared Validation (`packages/validation`)

**Files:**
- Create: `packages/validation/src/subscription.ts`
- Modify: `packages/validation/src/index.ts`

**Interfaces:**
- Produces: `subscriptionCheckoutSchema`, `subscriptionCancelSchema`,
  `subscriptionResponseSchema`, `entitlementsResponseSchema`,
  `plansResponseSchema`, `usageResponseSchema`, `trialResponseSchema`.

## Task 3: The Persistence (`apps/api`)

**Files:**
- Create: `apps/api/migrations/0009_aivo_billing.sql`
- Modify: `apps/api/src/db/types.ts`
- Create: `apps/api/src/db/repositories/subscription.repository.ts`
- Modify: `apps/api/test/fakes/memory.ts`

**Interfaces:**
- Produces: `SubscriptionRow`, `SubscriptionEventRow`, `FeatureUsageRow`,
  `SubscriptionRepository`, `SaveSubscriptionInput`, `UsageReservationResult`.

## Task 4: The Billing Feature (`apps/api`)

**Files:**
- Create: `apps/api/src/features/billing/billing.config.ts`
- Create: `apps/api/src/features/billing/billing.errors.ts`
- Create: `apps/api/src/features/billing/billing.schemas.ts`
- Create: `apps/api/src/features/billing/billing.service.ts`
- Create: `apps/api/src/features/billing/billing.guard.ts`
- Create: `apps/api/src/features/billing/billing.provider.ts`
- Create: `apps/api/src/features/billing/billing.routes.ts`
- Create: `apps/api/src/features/billing/billing.service.test.ts`
- Create: `apps/api/src/features/billing/billing.routes.test.ts`
- Modify: `apps/api/src/index.ts`
- Modify: `apps/api/src/openapi/document.ts`
- Modify: `apps/api/src/middleware/error.middleware.ts`
- Modify: `packages/types/src/index.ts` (the error code of the feature)

**Interfaces:**
- Produces: `PLAN_CATALOGUE`, `FEATURE_CATALOGUE`, `BillingService`,
  `FeatureGuard`, `SubscriptionError`, `BILLING_ROUTES`.

## Task 5: The Trial (`apps/api`)

**Files:**
- Modify: `apps/api/src/features/onboarding/onboarding.service.ts`
- Modify: `apps/api/src/features/onboarding/onboarding.routes.ts`
- Modify: `apps/api/src/index.ts`

**Interfaces:**
- The completion of the onboarding starts the trial of the user, exactly once.

## Task 6: The Feature Guards (`apps/api`)

**Files:**
- Modify: `apps/api/src/features/nutrition/nutrition.routes.ts`
- Modify: `apps/api/src/features/nutrition/scan/food-scan.service.ts`
- Modify: `apps/api/src/features/nutrition/recommendation/recommendation.service.ts`
- Modify: `apps/api/src/features/nutrition/planning/meal-plan.service.ts`
- Modify: `apps/api/src/features/coach/coach.routes.ts`
- Modify: `apps/api/src/features/coach/recommendation.service.ts`
- Modify: `apps/api/src/features/schedule/schedule.service.ts`
- Modify: `apps/api/src/features/weekly-report/weekly-report.service.ts`
- Modify: `apps/api/src/features/analysis/analysis.service.ts`
- Modify: `apps/api/src/index.ts`

**Interfaces:**
- `NUTRITION_SCAN`, `MEAL_RECOMMENDATION`, `MEAL_PLAN`, `MEAL_REPLACEMENT`,
  `AI_COACH`, `AI_SCHEDULE`, `ADAPTIVE_SCHEDULE`, `AI_WEEKLY_REPORT`,
  `HISTORY_DAYS`.

## Task 7: The Copy (`packages/i18n`)

**Files:**
- Create: `packages/i18n/src/dictionaries/subscription.ts`
- Modify: `packages/i18n/src/dictionaries/index.ts`
- Modify: `packages/i18n/src/index.ts`

## Task 8: The Route (`packages/navigation`)

**Files:**
- Modify: `packages/navigation/src/routes.ts`

## Task 9: The Web Client (`apps/web`)

**Files:**
- Create: `apps/web/src/features/billing/api.ts`
- Create: `apps/web/src/features/billing/subscription-screen.tsx`
- Create: `apps/web/app/(app)/profile/subscription/page.tsx`

## Task 10: The Mobile Client (`apps/mobile`)

**Files:**
- Create: `apps/mobile/src/features/billing/api.ts`
- Create: `apps/mobile/src/features/billing/hooks/use-subscription.ts`
- Create: `apps/mobile/src/features/billing/screens/subscription-screen.tsx`
- Create: `apps/mobile/src/app/(tabs)/profile/subscription/index.tsx`

## Task 11: Documentation

**Files:**
- Create: `docs/features/subscription-implementation.md`

---

## Deviations From The Spec To Record

1. The payment provider is behind an adapter and no provider is configured in
   the MVP, so the checkout, the portal, the restore and the webhook
   endpoints answer with `BILLING_PROVIDER_UNAVAILABLE` instead of pretending
   to charge a card. The subscription can be cancelled and resumed locally.
2. The quota windows are computed in UTC: a week starts on a Monday at
   00:00 UTC and a month is a calendar month in UTC.
3. The weekly meal plans are the ones that consume the `MEAL_PLAN` quota; a
   daily plan only needs the entitlement.
4. The ranking of the meal recommendations is deterministic today, so the
   `MEAL_RECOMMENDATION` quota is spent without an AI call. The quota is the
   one of the matrix of the specification.
5. The `HEALTH_AI` feature is exposed as an entitlement, but AIVO has no
   health conversation feature yet.
6. The history of the analysis is clamped by the `HISTORY_DAYS` entitlement
   (7 days on Free, 12 months on Plus, the whole history on Pro). The
   advanced dimensions are not blocked, because they carry no extra number
   beyond the range.
7. The notifications of the trial (day 0, day 4, day 6) are Phase 2: AIVO
   has no push infrastructure yet.
8. The cost dashboard and the subscription analytics are Phase 2: they need
   the production telemetry of the provider.
