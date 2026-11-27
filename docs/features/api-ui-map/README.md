# AIVO — API ↔ UI Feature Map

> Status: current as of 2026-11-17. Source of truth for which screen of which
> client calls which endpoint, and where the logic of every feature lives.

The API (`apps/api`) owns every decision and every number. The engine
(`packages/analytics`) computes the metrics; the services assemble them; the
clients (`apps/web`, `apps/mobile`) only render. This document maps every
endpoint to the screens that use it, so a change of a contract shows at once
which screens it touches.

Conventions:

- **Web URL** is the route of `apps/web/app/**/page.tsx` (route groups such as
  `(app)` are not part of the URL).
- **Mobile URL** is the route of `apps/mobile/src/app/**` (`(tabs)` is not part
  of the URL). Since the five-tab change, `/progress/*` redirects to
  `/coach/*` on Mobile (`docs/features/navigation/implementation.md` §10.1).
- **Metered** names the feature of the plan catalogue the call reserves
  (`apps/api/src/features/billing/billing.config.ts`). "Soft" means the
  service catches `SubscriptionError` and returns the deterministic result, so
  the client never sees `BILLING_*`.
- Every route except the public ones calls `requireAuth`
  (`apps/api/src/middleware/auth.middleware.ts`): a cookie on Web, a bearer
  token on Mobile.

## 1. How the API is mounted

`apps/api/src/index.ts` builds every feature router per request (so the
bindings are read from the active environment), strips the prefix and
forwards the request. There is no cron trigger and no queue in
`apps/api/wrangler.jsonc`: the daily plans and the weekly reports are
generated lazily, on the first read.

| Prefix | Routes file | Public routes |
| --- | --- | --- |
| — | `index.ts` | `GET /health`; `GET /openapi.json` and `GET /docs` behind `DOCS_PASSWORD` |
| `/auth` | `features/auth/auth.routes.ts` | OTP request and verify, OAuth start and callback, session exchange |
| `/onboarding` | `features/onboarding/onboarding.routes.ts` | — |
| `/profile` | `features/profile/profile.routes.ts` | — |
| `/body` | `features/body/body.routes.ts` | — |
| `/analysis` | `features/analysis/analysis.routes.ts` | — |
| `/dashboard` | `features/dashboard/dashboard.routes.ts` | — |
| `/missions` | `features/missions/missions.routes.ts` | — |
| `/schedule` | `features/schedule/schedule.routes.ts` | — |
| `/reports` | `features/weekly-report/weekly-report.routes.ts` | — |
| `/coach` | `features/coach/coach.routes.ts` | — |
| `/nutrition` | `features/nutrition/nutrition.routes.ts` | — |
| `/billing` | `features/billing/billing.routes.ts` | `GET /billing/plans` |

## 2. Authentication

| Endpoint | Web | Mobile |
| --- | --- | --- |
| `POST /auth/email/otp/request` | `auth/api.ts` `requestOtp` → `useAuth` → `/login` | `auth/api.ts` `requestOtp` → `useAuth` → `/login` |
| `POST /auth/email/otp/verify` | `verifyOtp` → `/verify` | `verifyOtp` → `/verify-otp` |
| `GET /auth/oauth/:provider` | `buildOAuthStartUrl` (a link) → `/login` | `buildOAuthStartUrl` → `useAuth.signInWithProvider` |
| `GET /auth/oauth/:provider/callback` | browser redirect, no client function | browser redirect, no client function |
| `POST /auth/session/exchange` | not used (the Web session is an HttpOnly cookie) | `exchangeCode` (deduplicated) → `/auth/callback` |
| `GET /auth/session` | `useAuth`, the guard of `(app)/layout.tsx`, `/profile/email` | `useAuth`, `/profile/email` |
| `GET /auth/identities` | `profile/api.ts` → `/profile/integrations` | `profile/api.ts` → `/profile/integrations` |
| `POST /auth/logout` | `/profile` sign-out button (**added 2026-11-17**) | `/profile` sign-out row |

## 3. Onboarding, profile and body

| Endpoint | Web | Mobile |
| --- | --- | --- |
| `GET /onboarding` | `onboarding-flow.tsx`, `useOnboardingGuard` → `/onboarding`, every `(app)` page | `useOnboarding` → `/onboarding`, root layout, `FinishSetupPrompt` |
| `PUT /onboarding` | `saveOnboardingDraft` → `/onboarding` | `useOnboarding` → `/onboarding` |
| `POST /onboarding/dismiss` | `dismissOnboarding` → `/onboarding` | `useOnboarding` → `/onboarding` |
| `POST /onboarding/complete` (starts the trial) | `completeOnboarding` → `/onboarding` | `useOnboarding` → `/onboarding` |
| `GET` / `PUT /profile/preferences` | `/profile/goals`, `/profile/preferences` | `useProfilePreferences` → same URLs |
| `GET` / `PUT /profile/body` | `/profile/body` | `useProfileBody` → `/profile/body` |
| `POST` / `GET /body/measurements` | `body-screen.tsx` → `/profile/personal` | `useBodyHistory`, `useSaveBodyMeasurement` → `/profile/personal` |

## 4. Dashboard, analysis and missions

| Endpoint | Web | Mobile |
| --- | --- | --- |
| `GET /dashboard` | `dashboard-screen.tsx` → `/home` and `/home?view=history` | `useDashboard` → `DashboardContent` → `/home` and `/home?view=history` |
| `GET /analysis/overview` | `analysis-dashboard.tsx` → `/progress`, `/progress/analysis` | `useAnalysis` → `/coach/analysis` |
| `GET /analysis/{body,nutrition,workouts,movement,recovery,insights}` | `readAnalysisDimension` → `/progress/analysis/:dimension` | `useAnalysisDimension` → `/coach/analysis/:dimension` |
| `GET /missions/today` | `missions-widget.tsx` → `/home`, `/plan`, `/home/missions` | `useMissions` → `/home`, `/plan` (goal and streak cards), `/home/missions` |
| `POST /missions/:id/complete` | `missions-widget.tsx` | `useMissions.complete` |
| `GET /missions/calendar`, `GET /missions/streak` | `streak-screen.tsx` → `/home/streak`, `/progress/streak` | `useStreak` → `/home/streak`, `/coach/streak` |

The history window of the analysis is the `HISTORY_DAYS` entitlement (7 days
on Free, 365 on Plus, unlimited on Pro); it never throws `BILLING_*`. The six
per-dimension functions of both `analysis/api.ts` are reached through
`readAnalysisDimension` only.

## 5. Schedule and weekly reports

| Endpoint | Metered | Web | Mobile |
| --- | --- | --- | --- |
| `GET /schedule/today` | `AI_SCHEDULE`, soft | `/plan/today` | `useScheduleToday` → `/plan/today`, `PlanOfDay` on `/plan` |
| `GET /schedule/week` | `AI_SCHEDULE`, soft | `/plan/week`, `/plan/calendar` | `useScheduleWeek`, `useScheduleCalendar` → same URLs |
| `GET` / `PUT /schedule/preferences` | — | `/plan/schedule/preferences` | `useSchedulePreferences` → same URL |
| `POST /schedule/items` | — | `/plan/calendar` | `useScheduleCalendar` |
| `PUT /schedule/items/:id` | — | `/plan/today` (status `COMPLETED` only) | `useScheduleToday.complete` |
| `POST /schedule/items/:id/move` | — | `/plan/calendar` | `useScheduleCalendar.move` |
| `POST /schedule/items/:id/skip` | — | `/plan/today` | `useScheduleToday.skip` → `/plan/today` |
| `POST /schedule/items/:id/swap-meal` | `MEAL_REPLACEMENT`, soft | `swapScheduleMeal` → `/plan/today` (the "Đổi món" button) | `useScheduleToday.swapMeal` → `/plan/today` |
| `POST /schedule/items/:id/swap-exercise` | — | `swapScheduleExercise` → `/plan/today` (the swap button of an exercise) | `useScheduleToday.swapExercise` → `/plan/today` |
| `GET /reports`, `GET /reports/latest` | `AI_WEEKLY_REPORT`, soft | `/progress/reports` | `useWeeklyReports` → `/coach/reports` |
| `GET /reports/:id` | — | `/progress/reports/weekly/:reportId` | `useWeeklyReport` → `/coach/reports/weekly/:reportId` |
| `GET` / `PUT /reports/preferences` | — | `/progress/reports/preferences`, `/profile/email` | `useWeeklyReportPreferences` → `/coach/reports/preferences`, `/profile/notifications`, `/profile/notifications/report`, `/profile/email` |

`AI_SCHEDULE` is reserved only when a day is generated for the first time
(`schedule.service.ts` `ensureDayPlan` → `explanationFor`). A refused
reservation leaves the explanation empty and keeps the plan of the engine.

**Changed 2026-11-17.** `GET /schedule/week` now carries `summary`
(`ScheduleWeekSummary`: workouts, recovery, total, completed, missed,
remaining, workout minutes), and every day summary carries `remainingItems`.
Both are counted by `summarizeScheduleWeek` / `summarizeScheduleDay` of
`packages/analytics`. The two clients used to count the week with `reduce` and
the day remaining as `total - completed`, which also counted a skipped or a
missed activity as "left to do". The change only adds fields; the API must be
deployed before the clients read them.

## 6. Coach

| Endpoint | Metered | Web | Mobile |
| --- | --- | --- | --- |
| `POST /coach/workout-sessions` | — | not used (the session by camera is a Mobile feature) | `workout-session-screen.tsx` → `/plan/workout/session` |
| `GET /coach/workout-sessions` | — | `/coach`, `/coach/history` | `useWorkoutSessions` → `/plan/workout/history` |
| `GET /coach/workout-sessions/:id` | — | `/plan/workout/session/:sessionId` | `useWorkoutSession` → same URL |
| `GET /coach/body-state` | — | `/coach` | `useCoachReadiness` → the badge of the workout view (`/plan?view=workout`), `/plan/workout/summary` |
| `GET /coach/recommendations` | — (see §9) | `/coach` | `CoachSuggestions` (`/plan?view=workout`), `/plan/workout/summary` |
| `POST /coach/chat` | `AI_COACH` | `/coach/chat/new`, `/coach/chat/:id` with paywall | `useCoachConversation`, `CoachChatScreen` with paywall |
| `GET /coach/chat/conversations` | — | `/coach/chat` | `useCoachConversations` → `/coach`, `/coach/chat` |
| `GET /coach/chat/conversations/:id` | — | `/coach/chat/:id` | `useCoachConversation` → `/coach/chat/:id` |

## 7. Nutrition

| Endpoint | Metered | Web | Mobile |
| --- | --- | --- | --- |
| `POST /nutrition/scans` | `NUTRITION_SCAN` | `/plan/nutrition/scan` with paywall | `useFoodScan` → scan screen with paywall |
| `GET /nutrition/scans/:id` | — | scan flow | scan flow |
| `POST` / `PUT` / `DELETE /nutrition/meals[/:id]` | — | log, scan confirm, history, home | same |
| `GET /nutrition/today`, `GET /nutrition/history` | — | `/plan/nutrition`, `/plan/nutrition/history` | same |
| `GET /nutrition/foods` | — | food library (`/plan/nutrition/log`) | same |
| `POST /nutrition/recommendations` | `MEAL_RECOMMENDATION` | `RecommendationPanel` (`/meals`, `/plan/nutrition/recommendations`) with paywall | `MealRecommendationPanel` (`/meals`) with paywall |
| `POST /nutrition/meal-plans` | `MEAL_PLAN` | `/plan/nutrition/meal-plan` with paywall | `/meals/plan` with paywall |
| `GET /nutrition/meal-plans` | — | meal plan screen, Meals | same |
| `GET /nutrition/meal-plans/:id` | — | `getMealPlan` | not used (the list returns full plans) |
| `POST .../meals/:mealId/replace` | `MEAL_REPLACEMENT` | meal plan screen, paywall **added 2026-11-17** | meal plan screen with paywall |
| `POST .../meals/:mealId/complete` | — | meal plan screen | meal plan screen |

## 8. Billing

| Endpoint | Auth | Web | Mobile |
| --- | --- | --- | --- |
| `GET /billing/plans` | public | `/profile/subscription`, landing pricing (`#pricing`, **added 2026-11-17**) | subscription screen |
| `GET /billing/subscription`, `/entitlements`, `/usage`, `/trial` | yes | `/profile/subscription` | `useSubscription` → `/profile/subscription` |
| `POST /billing/cancel`, `/resume` | yes | `/profile/subscription` | same |
| `POST /billing/checkout`, `/portal`, `/restore` | yes | not called: the beta notice opens instead (§8.2) | same |

No payment provider is configured: checkout and portal answer
`BILLING_PROVIDER_UNAVAILABLE` (501), and both clients say so. Every metered
screen shows `FeaturePaywall` on `BILLING_FEATURE_LOCKED` (403) and
`BILLING_QUOTA_EXCEEDED` (402). The limit of an entitlement is worded by
`entitlementLimitCopy` of `@aivo/billing-content`, so `HISTORY_DAYS` reads
"7 ngày gần nhất" and never "7 / ngày" (the bug of both subscription screens,
fixed 2026-11-17).

## 8.1 Live check of the deployment (2026-11-17, 22:45 and 22:57 ICT)

Probed without credentials, so nothing was written
(`.turbo/probe-live.mjs`, git-ignored).

| Check | Result |
| --- | --- |
| `GET https://api.aivo.website/health` | `ok`. 22:45: `f8b33e29`. 22:57: `3d315b9e`, the commit that carries the week `summary` |
| Operations of the deployed `/openapi.json` | 74, the same set as §2–§8 plus `/health`: every client call of this map has a route. At 22:57 the schema of `GET /schedule/week` carries `summary` and `remainingItems` |
| Protected operations without a session | 66 of 67 answer `401 SESSION_INVALID`. `POST /auth/logout` answers `204`: the sign-out is idempotent, by design |
| CORS from `https://web.aivo.website` | allowed with credentials on `/dashboard`, `/billing/plans`, `/schedule/week`, `/coach/chat` |
| `POST /auth/email/otp/request` with an invalid email | `400 INVALID_REQUEST`, no mail sent |
| `GET /billing/plans` | Free 0đ, Plus 79.000đ / 790.000đ, Pro 149.000đ / 1.490.000đ, price version `V1`, trial 7 days |
| `https://web.aivo.website/` | serves an older build: the old hero, no `#pricing`. `/home`, `/plan`, `/plan/missions`, `/progress/goals`, `/profile`, `/login` answer `200` |

The API of `3d315b9` is live, so the clients may read the week `summary`.
The Web at `web.aivo.website` still serves an older build (the old hero, no
`#pricing`) at 22:57. Not committed yet: the beta notice and the two periods
of the dashboard and the analysis (both clients).

The screens behind the sign-in were not exercised against the live API: that
needs an account (an OTP of a real mailbox), which the probe does not have.

## 8.2 Product choices of the clients (2026-11-17)

- **Two periods.** The analysis and the dashboard offer "1 tuần" (`7d`) and
  "1 tháng" (`30d`) only, on both clients. The API still accepts `3m`, `6m`,
  `1y` and `all`, so an old link keeps working; no contract changed.
- **Beta notice.** Choosing a plan, managing the payment and restoring a
  purchase open the notice "Phiên bản beta" (a modal dialog on Web, the
  native alert on Mobile) and never call `POST /billing/checkout`, `/portal`
  or `/restore`. Cancel and resume of a running trial still call the API.

## 9. Open gaps

| Gap | Where | Proposed fix | Decision needed |
| --- | --- | --- | --- |
| The coach recommendations are never generated. `GET /coach/recommendations` only reads stored rows (`RecommendationService.getLatest`), and `recommend()` has no caller in `apps/api/src`. | `coach.routes.ts`, `recommendation.service.ts` | Call `recommend()` after `POST /coach/workout-sessions` stores a new session, with the body state of the session. | Yes. Each upload would reserve `AI_COACH` for the optional explanation, which the Free plan shares with the chat (10 a week). Degrades softly on `SubscriptionError`. |
| The missions widget of Mobile counts `total - completed` for "missions left". | `apps/mobile/src/features/missions/components/missions-widget.tsx` | Add `remainingMissionCount` to the progress of `GET /missions/today`, counted in `packages/analytics`. | No. |
| `PUT /schedule/items/:id` is only used to mark an activity done. | both clients | Editing an activity (time, title) has no UI yet. | Product scope. |
| The weekly report headline is written in English by the engine. | `weekly-report` service | Send a kind and values, and write the sentence in the clients. | Contract change. |

## 10. Calculations left in the clients

They are presentation only and allowed: rounding a fraction of the server to a
percentage, the geometry of a chart, a unit conversion of a server value for
display (`durationSeconds / 60` on the Web coach dashboard), and the wizard
step of the onboarding. The device-measured metrics of a workout session
(average rep duration, duration) are computed on Mobile by design: the device
measures and uploads, and the server stores the truth.
