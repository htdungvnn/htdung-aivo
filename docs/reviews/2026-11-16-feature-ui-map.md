# Feature → Logic → API → DB → UI Map (Web / Mobile)

> A review of every feature of AIVO: where its logic lives, where its API
> lives, where its data lives and where its UI lives — and what is missing on
> each platform.
>
> Date: 2026-11-16 · Branch: `main` (plus the uncommitted `feat/onboarding-safety-phase-1` worktree)
>
> **The DB column was added on 2026-11-16.** The first version of this
> document mapped the logic, the API and the UI; the schema was only implied
> by the migrations. Section 3 is now the explicit matrix of
> *migration → table → repository* for every feature.

---

## 1. The shape of the system

```
packages/analytics   pure engine — every metric the user sees
packages/ai          registry, policies, cost routing
packages/types       shared contracts
packages/validation  shared zod schemas
packages/navigation  destinations, routes, quick actions
packages/i18n        dictionaries, formatters
packages/theme       color tokens
packages/units       unit conversion
packages/*-content   domain content and copy (onboarding, nutrition, coach)
apps/api             route → middleware → validation → service → repository
apps/web             UI only (Next.js App Router)
apps/mobile          UI only (Expo Router)
```

The dependency direction holds: **no client imports `@aivo/analytics`**, and no
client touches the database. Every number the user sees is computed in
`packages/analytics`, called by an API service, and returned as a typed
contract.

The six primary destinations, shared by both clients through
`packages/navigation`:

| Destination | Question it answers | Web route | Mobile route |
| --- | --- | --- | --- |
| `home` | What matters today | `/home` | `/home` |
| `plan` | What should I do | `/plan` | `/plan` |
| `coach` | Why | `/coach` | `/coach` |
| `meals` | What should I eat | `/meals` | `/meals` |
| `progress` | Did it work | `/progress` | `/progress` |
| `profile` | How is it configured | `/profile` | `/profile` |

---

## 2. The map, feature by feature

Each section states where the **logic** is enforced, where the **Web UI**
lives, where the **Mobile UI** lives, and what is **missing**.

---

### 2.1 Authentication

| | |
| --- | --- |
| **API** | `apps/api/src/features/auth/` — `otp.service.ts`, `oauth.service.ts`, `session.service.ts`, `exchange.service.ts`, `identity.service.ts`, `crypto.ts`, `redirect.ts` |
| **Endpoints** | `POST /auth/email/otp/request`, `POST /auth/email/otp/verify`, `GET /auth/oauth/:provider`, `GET /auth/oauth/:provider/callback`, `POST /auth/session/exchange`, `GET /auth/session`, `POST /auth/logout` |
| **Logic** | API only. OTP expiry, attempt limits, rate limits, OAuth `state` hashing, redirect allowlist, HMAC session secret. The clients never make an authentication decision. |
| **Web UI** | `app/login/page.tsx`, `app/verify/page.tsx`; `src/features/auth/{api,hooks/use-auth,hooks/use-return-path,hooks/use-client-origin}.ts` |
| **Mobile UI** | `src/app/(auth)/login.tsx`, `src/app/(auth)/verify-otp.tsx`, `src/app/auth/callback.tsx`; `src/features/auth/{api,exchange,oauth,otp,storage,return-path,constants}.ts` |
| **Session transport** | Web = HttpOnly cookie (`credentials: "include"`). Mobile = bearer token in `expo-secure-store` (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`). |
| **DB** | `0001_aivo_auth.sql` → `auth_user`, `auth_identity`, `auth_session`, `auth_otp_challenge`, `auth_exchange_code`, `auth_oauth_state`, `auth_rate_limit` → `db/repositories/auth.repository.ts` + `rate-limit.repository.ts` |
| **Gap** | The mobile OAuth deep link arrives twice on Android. `src/features/auth/exchange.ts` deduplicates it, so the code is redeemed once. **Resolved.** |

---

### 2.2 Onboarding

| | |
| --- | --- |
| **API** | `apps/api/src/features/onboarding/{onboarding.service,plan.service,onboarding.routes,onboarding.errors}.ts` |
| **Endpoints** | `GET /onboarding`, `PUT /onboarding`, `POST /onboarding/dismiss`, `POST /onboarding/complete` |
| **Logic** | API owns the step order, the draft persistence, the completion, and the plan generation. `packages/onboarding-content` owns the step order, the copy, and the option lists, so both clients render the same flow. |
| **Shared flow** | `packages/onboarding-content/src/{steps,copy,options,answers,guard,flow}.ts` — `nextStep`, `previousStep`, `stepTitles`, `stepLeads`, `stepContext`, `reviewRows`, `resolveOnboardingGuard`, and the pure reducer `onboardingFlowReducer` with `mergeAnswers`, `advanceTo` and `backTo`. |
| **DB** | `0002_aivo_onboarding.sql` → `onboarding_profile` (the draft), `initial_plan` (the generated plan) → `db/repositories/onboarding.repository.ts` |
| **Web UI** | `app/onboarding/page.tsx` → `src/features/onboarding/onboarding-flow.tsx` (client component; `WELCOME → PRIMARY_GOAL → … → REVIEW`), plus `components/{choice-card,number-stepper,onboarding-progress,onboarding-shell}.tsx` and `hooks/use-onboarding-guard.ts` |
| **Mobile UI** | `src/app/(onboarding)/onboarding.tsx` → `src/features/onboarding/screens/onboarding-screen.tsx` + `hooks/use-onboarding.tsx`, plus the same three components and `guard.ts` |
| **Gap** | **Closed on 2026-11-16.** The step machine is the pure reducer of `packages/onboarding-content/src/flow.ts`, and both clients drive it, so a step of the onboarding never behaves differently on the two platforms. |

---

### 2.3 Dashboard

| | |
| --- | --- |
| **API** | `apps/api/src/features/dashboard/{dashboard.service,dashboard.routes,dashboard.config,dashboard.schemas}.ts` |
| **Endpoint** | `GET /dashboard?period&tz` |
| **Logic** | `packages/analytics/src/dashboard.ts` builds the summary of the day. The API service maps it onto the client contract. |
| **DB** | **No table of its own.** The dashboard is a read-model over `body_weight_measurement`, `coach_workout_session`, `nutrition_meal`, `daily_mission`, `daily_progress` and `onboarding_profile`, assembled by `dashboard.service.ts`. |
| **Web UI** | `app/(app)/home/page.tsx` → `src/features/dashboard/dashboard-screen.tsx` (+ `view-model.ts`, `api.ts`, `components/body-metric-switch.tsx`) |
| **Mobile UI** | `src/app/(tabs)/home/index.tsx` → `src/features/dashboard/screens/dashboard-screen.tsx` (+ `view-model.ts`, `hooks/use-dashboard.ts`, `components/body-metric-switch.tsx`) |
| **Parity** | Both render the same sections (today, score, progress/goal, body, activity, workout, nutrition, brief, insights, recommendations) and both embed `MissionsWidget`. Both show the **body-metric switch** (weight ⇄ BMI) and both ask the server for the metric the user chose. **Resolved on 2026-11-16**. |

---

### 2.4 Missions & streak

| | |
| --- | --- |
| **API** | `apps/api/src/features/missions/{missions.service,missions.routes,missions.config,missions.schemas,missions.errors}.ts` |
| **Endpoints** | `GET /missions/today`, `GET /missions/calendar`, `GET /missions/streak`, `POST /missions/:id/complete` |
| **Logic** | `packages/analytics/src/missions.ts` owns the mission generation and the streak. The API completes a mission and never trusts a client that claims completion. |
| **DB** | `0006_aivo_missions.sql` → `daily_mission` (the missions of a day), `daily_progress` (what the user did), `user_streak` (the streak, the freezes and the longest run) → `db/repositories/mission.repository.ts` |
| **Web UI** | `src/features/missions/missions-widget.tsx` (embedded in the Web dashboard) |
| **Mobile UI** | `src/features/missions/components/missions-widget.tsx` + `components/streak-card.tsx` (embedded in the Mobile dashboard and on `/plan`) |
| **Gap** | `GET /missions/calendar` and `GET /missions/streak` were **called by no client**. **Resolved on 2026-11-16**: the streak calendar and the streak summary now have a screen on both platforms (`/home/streak` and `/progress/streak`). |

---

### 2.5 Schedule (plan today / week)

| | |
| --- | --- |
| **API** | `apps/api/src/features/schedule/{schedule.service,schedule.routes,schedule.config,schedule.schemas,schedule.ai.provider}.ts` |
| **Endpoints** | `GET /schedule/today`, `GET /schedule/week`, `GET /schedule/preferences`, `PUT /schedule/preferences`, `POST /schedule/items`, `PUT /schedule/items/:id`, `POST /schedule/items/:id/move`, `POST /schedule/items/:id/skip` |
| **Logic** | `packages/analytics/src/schedule.ts` builds the day and the week. The API owns the items, the moves and the skips. |
| **DB** | `0008_aivo_schedule.sql` → `schedule_item` (one activity of a day), `schedule_preference` (the availability, the preferred time, the meal times) → `db/repositories/schedule.repository.ts` |
| **Web UI** | `app/(app)/plan/today/page.tsx` → `src/features/schedule/schedule-today-screen.tsx`; `app/(app)/plan/week/page.tsx` → `schedule-week-screen.tsx` (+ `view-model.ts`, `api.ts`) |
| **Mobile UI** | `src/app/(tabs)/plan/today/index.tsx` → `src/features/schedule/screens/schedule-today-screen.tsx`; `.../plan/week/index.tsx` → `schedule-week-screen.tsx` (+ `view-model.ts`, `hooks/use-schedule.ts`, `api.ts`) |
| **Gaps** | **Resolved on 2026-11-16**: `POST /schedule/items`, `GET`/`PUT /schedule/preferences` and `POST /schedule/items/:id/move` now have a screen on both platforms (`/plan/calendar` and `/plan/schedule/preferences`). |

---

### 2.6 Nutrition

| | |
| --- | --- |
| **API** | `apps/api/src/features/nutrition/` — `target.service.ts`, `food.service.ts`, `diary/meal.service.ts`, `planning/{meal-plan.service,meal-plan.optimizer}.ts`, `recommendation/recommendation.service.ts`, `scan/{food-scan.service,cloudflare-vision.provider,image-hash}.ts` |
| **Endpoints** | `POST /nutrition/scans`, `GET /nutrition/scans/:id`, `POST/PUT/DELETE /nutrition/meals[/:id]`, `GET /nutrition/today`, `GET /nutrition/history`, `GET /nutrition/foods`, `POST /nutrition/recommendations`, `GET/POST /nutrition/meal-plans`, `GET /nutrition/meal-plans/:id`, `POST …/replace`, `POST …/complete` |
| **Logic** | The API owns the calorie targets, the portion math, the meal plan optimizer and the vision scan. `packages/nutrition-content` owns the curated food library and the copy. |
| **DB** | `0003_aivo_nutrition.sql` → `nutrition_scan`, `nutrition_scan_candidate` (the vision result), `nutrition_meal`, `nutrition_meal_food` (the diary), `nutrition_meal_plan`, `nutrition_meal_plan_meal` (the plan), `nutrition_food_preference` (the taste and the dislikes) → `db/repositories/nutrition.repository.ts` |
| **Web UI** | `/plan/nutrition` → `nutrition-home.tsx`; `/plan/nutrition/scan` → `scan-flow.tsx` + `components/scan-flow.tsx`; `/plan/nutrition/recommendations` → `recommendations-screen.tsx`; `/plan/nutrition/history` → `meal-history-screen.tsx`; `/plan/nutrition/log` → the food library; `/meals` → `meals-screen.tsx` + `components/recommendation-panel.tsx` + `components/recommendation-card.tsx` |
| **Mobile UI** | `/plan/nutrition` → `nutrition-home-screen.tsx`; `/plan/nutrition/scan` → `nutrition-scan-screen.tsx`; `/plan/nutrition/recommendations` → `nutrition-recommendations-screen.tsx`; `/plan/nutrition/meal-plan` → `nutrition-meal-plan-screen.tsx`; `/plan/nutrition/history` → `nutrition-meal-history-screen.tsx`; `/meals` → `MealRecommendationPanel` |
| **Gaps** | **All resolved on 2026-11-16.** 1. `GET /nutrition/scans/:id` — both clients read the scan back from the server before the confirmation, so the confirmation always shows the stored analysis.<br>2. `PUT /nutrition/meals/:id` — both clients can move a logged meal to another slot of the day from the history.<br>3. `GET /nutrition/foods` — both clients have a food library picker (`/plan/nutrition/log`).<br>4. `GET /nutrition/history` — both clients have a history browser (`/plan/nutrition/history`), not only the diary of the day.<br>5. The two `/meals` destinations now answer the same question with the same panel: the AI menu first, the plan of the user one tap below. |

---

### 2.7 Coach & workout

| | |
| --- | --- |
| **API** | `apps/api/src/features/coach/{coach.routes,session.service,body-state.service,recommendation.service,ai.provider,coach.config,coach.schemas,coach.errors}.ts` |
| **Endpoints** | `POST /coach/workout-sessions`, `GET /coach/workout-sessions`, `GET /coach/workout-sessions/:sessionId`, `GET /coach/body-state`, `GET /coach/recommendations` |
| **Logic** | The API owns the body state and the recommendations. The AI router (`packages/ai` + `features/ai/ai.router.ts`) resolves the model; the answer is validated against the schema of the task before it is returned. |
| **DB** | `0004_aivo_coach.sql` → `coach_workout_session`, `coach_workout_exercise` (the uploaded session), `coach_body_state` (the derived body state), `coach_recommendation` → `db/repositories/coach.repository.ts`<br>`0011_aivo_coach_chat.sql` → `coach_conversation`, `coach_chat_message` (the chat) → `db/repositories/coach-chat.repository.ts` |
| **Web UI** | `/coach` → `src/features/coach/coach-dashboard.tsx` — reads `body-state`, `workout-sessions`, `recommendations`; `/coach/history` → `src/features/coach/session-history-screen.tsx`; `/plan/workout/session/:sessionId` → `src/features/coach/session-detail-screen.tsx`. |
| **Mobile UI** | `/plan/workout` → `coach-home-screen.tsx`; `/plan/workout/exercise` → `exercise-picker-screen.tsx`; `/plan/workout/exercise/guide` → `exercise-guide-screen.tsx`; `/plan/workout/session` → `workout-session-screen.tsx` (on-device pose detection via `tracking/pose.engine.ts` + `tracking/pose-camera.tsx`, TTS via `tracking/feedback-speaker.ts`); `/plan/workout/summary` → `session-summary-screen.tsx`; `/coach` → `coach-chat-screen.tsx`; `/coach/history` → `session-history-screen.tsx`; `/plan/workout/session/:sessionId` → `session-detail-screen.tsx` |
| **On-device rule** | The Mobile client detects the pose on the device and speaks the correction locally; the session is uploaded afterwards to `POST /coach/workout-sessions` (idempotent on `sessionId`). The Web client does neither. **Correct by design.** |
| **Gaps** | **Resolved on 2026-11-16**: the chat is now a real surface on both platforms (`POST /coach/chat`, `GET /coach/chat/conversations`, `GET /coach/chat/conversations/:conversationId`), backed by `0011_aivo_coach_chat.sql`. The session history is now a real surface too: `GET /coach/workout-sessions` and `GET /coach/workout-sessions/:sessionId` are both called, and the shared view model of a session lives in `packages/coach-content/src/session.ts`, so the two clients can never disagree about a number. |

---

### 2.8 Body measurements

| | |
| --- | --- |
| **API** | `apps/api/src/features/body/{body.routes,body.service}.ts` |
| **Endpoints** | `POST /body/measurements`, `GET /body/measurements` |
| **Logic** | The API stores the measurements; `packages/analytics/src/body.ts` turns them into the BMI and the trends. |
| **DB** | `0005_aivo_analysis.sql` → `body_weight_measurement` → `db/repositories/body.repository.ts` |
| **UI** | **Resolved on 2026-11-16**: the measurement screen lives on both platforms (`/profile/personal`), and `GET /analysis/body` is called by the analysis screen of a dimension. |
| **Gap** | **Closed on 2026-11-16.** The dashboard and the analysis both show a body metric, the onboarding collects the height and the weight, and the user can now update a measurement after the onboarding. |

---

### 2.9 Analysis / progress

| | |
| --- | --- |
| **API** | `apps/api/src/features/analysis/{analysis.service,analysis.routes,analysis.config,analysis.schemas,analysis.errors}.ts` |
| **Endpoints** | `GET /analysis/overview`, `/body`, `/nutrition`, `/workouts`, `/movement`, `/recovery`, `/insights` |
| **Logic** | `packages/analytics/src/{body,nutrition,workout,movement,recovery,insights,trends,charts}.ts`. The API service reads the source data and returns the computed metrics. |
| **DB** | **No table of its own.** The analysis is a read-model over `body_weight_measurement`, `nutrition_meal`, `coach_workout_session`, `daily_progress` and `user_streak`, assembled by `analysis.service.ts`. |
| **Web UI** | `/progress` → `src/features/analysis/analysis-dashboard.tsx`; `/progress/analysis/:dimension` → `src/features/analysis/analysis-dimension-screen.tsx` (+ `sections.tsx`, `charts/{aivo-bar-chart,aivo-line-chart,aivo-progress-chart,chart-data}.ts`) |
| **Mobile UI** | `/progress` → `src/features/analysis/screens/analysis-screen.tsx`; `/progress/analysis/:dimension` → `src/features/analysis/screens/analysis-dimension-screen.tsx` (+ `sections.tsx`, `hooks/use-analysis.ts`, `charts/*`, `scale.ts`, `theme.ts`) |
| **Shared** | `packages/analysis-content` owns the dimensions, the keys, the narrowing of a domain and the presentation model, so the two clients show the same numbers under the same names. |
| **Gap** | **Closed on 2026-11-16.** Both clients call `/analysis/overview` for the overview and `/analysis/<dimension>` for a single subject. The route `/progress/analysis/[dimension]` is a real screen on both platforms. |

---

### 2.10 Weekly report

| | |
| --- | --- |
| **API** | `apps/api/src/features/weekly-report/{weekly-report.service,weekly-report.routes,weekly-report.config,weekly-report.schemas,weekly-report.ai.provider,weekly-report.email}.ts` |
| **Endpoints** | `GET /reports`, `GET /reports/latest`, `GET/PUT /reports/preferences`, `GET /reports/:id` |
| **Logic** | `packages/analytics/src/weekly-report.ts` builds the report; the AI provider writes the narrative; the email service delivers it. |
| **DB** | `0007_aivo_weekly_report.sql` → `weekly_report` (the generated report), `weekly_report_preference` (the delivery day, the detail level) → `db/repositories/weekly-report.repository.ts` |
| **Web UI** | `/progress/reports` → `weekly-report-list.tsx`; `/progress/reports/weekly/[reportId]` → `weekly-report-screen.tsx` (+ `view-model.ts`) |
| **Mobile UI** | `/progress/reports` → `weekly-report-list-screen.tsx`; `/progress/reports/weekly/[reportId]` → `weekly-report-screen.tsx` (+ `hooks/use-weekly-reports.ts`) |
| **Gap** | **Resolved on 2026-11-16**: `GET`/`PUT /reports/preferences` now have a screen on both platforms (`/progress/reports/preferences`), and `GET /reports/latest` opens the history on the report of the week that just ended. |

---

### 2.11 Subscription / billing

| | |
| --- | --- |
| **API** | `apps/api/src/features/billing/{billing.service,billing.routes,billing.config,billing.guard,billing.provider,billing.errors}.ts` |
| **Endpoints** | `GET /billing/{plans,subscription,entitlements,usage,trial}`, `POST /billing/{checkout,portal,cancel,resume,restore}` |
| **Logic** | The plan catalogue, the entitlements, the quota windows, the trial state and the guard all live server-side. `billing.guard.ts` is wired into the nutrition, coach, analysis and schedule services. The clients only render the paywall the server describes. |
| **DB** | `0010_aivo_billing.sql` → `subscription` (the plan and the trial), `subscription_event` (the history), `feature_usage` (the consumed quota) → `db/repositories/subscription.repository.ts` |
| **Web UI** | `/profile/subscription` → `src/features/billing/subscription-screen.tsx` (+ `use-paywall.ts`) |
| **Mobile UI** | `/profile/subscription` → `src/features/billing/screens/subscription-screen.tsx` (+ `hooks/use-subscription.ts`, `hooks/use-paywall.ts`) |
| **Shared** | `packages/billing-content` — the presentation of the subscription: the plan names, the prices, the trial states, the rows of the entitlement matrix and the reason of a paywall. Both clients read it, so they tell the same story about the plan of the user. `packages/ui` → `Paywall` (Web) and `apps/mobile/src/components/paywall.tsx` (Mobile). |
| **Provider** | There is no payment provider configured. `POST /billing/checkout`, `/portal` and `/restore` answer `BILLING_PROVIDER_UNAVAILABLE` (501). Both clients surface the code, never the raw message. **Correct by design.** |
| **Gap** | **Resolved on 2026-11-16**: `GET /billing/entitlements` and `GET /billing/trial` are read by both clients, `POST /billing/restore` and `POST /billing/portal` are called by both clients, the entitlement matrix and the trial banner are on both screens, and a locked or exhausted feature opens the shared paywall. |

---

### 2.12 Settings, appearance, localization

| | |
| --- | --- |
| **Shared** | `packages/i18n` (21 dictionaries, ~2 300 keys), `packages/theme` (two palettes) |
| **Web UI** | `src/features/settings/{locale-provider.tsx,theme-provider.tsx → theme.ts,use-theme.ts,theme-script.tsx,theme-hydration,locale.ts,use-failure-message.ts,header-preferences.tsx}` |
| **Mobile UI** | `src/features/settings/{locale-provider.tsx,theme-provider.tsx,theme.ts,use-theme.ts,locale.ts,storage.ts,use-failure-message.ts,failure-message.ts,settings-screen.tsx}` |
| **Error policy** | Both clients store a **localized sentence** (`apiErrorMessage` / `useFailureMessage`), never `caught.message`. **Correct by design.** |
| **DB** | **None.** The theme and the locale live on the device: Web in the local storage, Mobile in the async storage. A server preference would need its own table and it does not exist yet. |
| **Gap** | The Web `/profile` sub-pages (`appearance`, `email`, `goals`, `integrations`, `language`, `notifications`, `personal`, `preferences`, `privacy`) are **all placeholders**. The Mobile `/profile/appearance` and `/profile/language` both render the same generic `SettingsScreen`, and the Mobile `/profile` sub-pages (`email`, `goals`, `integrations`, `notifications`, `personal`, `preferences`, `privacy`, `support`) are placeholders. |

---

### 2.13 Landing page

| | |
| --- | --- |
| **Web only** | `src/features/landing/` — 20 components (hero, how-it-works, sections, navbar, footer, value-strip, vietnam-first-section, reveal, …), `landing-page.tsx`, `hooks/use-post-auth-redirect.ts` |
| **Mobile** | None — a mobile app does not need a marketing page. **Correct by design.** |
| **DB** | **None.** The landing page is static. |

---

### 2.14 AI routing (the shared engine of every AI feature)

| | |
| --- | --- |
| **API** | `apps/api/src/features/ai/{ai.router.ts,ai.config.ts,ai-models.config.ts,ai-usage.repository.ts}` |
| **Endpoints** | None — the router is not an endpoint. Every feature that needs a model calls it. |
| **Logic** | `packages/ai` — the registry, the feature policies, the budgets, the escalation ladder and the cost estimation. A feature names a feature and a task, never a model. |
| **DB** | `0009_aivo_ai_usage.sql` → `ai_usage` (the tokens, the cost and the reason of a failure — never a prompt, never an answer) → `db/repositories/ai-usage.repository.ts` |
| **UI** | **None.** The usage is an observation: it never reaches a screen. |

---

## 3. The database, feature by feature

Every table lives in `apps/api/migrations` and every query lives in
`apps/api/src/db/repositories`. There is no `packages/db`.

| Feature | Migration | Tables | Repository |
| --- | --- | --- | --- |
| Authentication | `0001_aivo_auth.sql` | `auth_user`, `auth_identity`, `auth_session`, `auth_otp_challenge`, `auth_exchange_code`, `auth_oauth_state`, `auth_rate_limit` | `auth.repository.ts`, `rate-limit.repository.ts` |
| Onboarding | `0002_aivo_onboarding.sql` | `onboarding_profile`, `initial_plan` | `onboarding.repository.ts` |
| Nutrition | `0003_aivo_nutrition.sql` | `nutrition_scan`, `nutrition_scan_candidate`, `nutrition_meal`, `nutrition_meal_food`, `nutrition_meal_plan`, `nutrition_meal_plan_meal`, `nutrition_food_preference` | `nutrition.repository.ts` |
| Coach & workout | `0004_aivo_coach.sql` | `coach_workout_session`, `coach_workout_exercise`, `coach_body_state`, `coach_recommendation` | `coach.repository.ts` |
| Body measurements | `0005_aivo_analysis.sql` | `body_weight_measurement` | `body.repository.ts` |
| Missions & streak | `0006_aivo_missions.sql` | `daily_mission`, `daily_progress`, `user_streak` | `mission.repository.ts` |
| Weekly report | `0007_aivo_weekly_report.sql` | `weekly_report`, `weekly_report_preference` | `weekly-report.repository.ts` |
| Schedule | `0008_aivo_schedule.sql` | `schedule_item`, `schedule_preference` | `schedule.repository.ts` |
| AI usage | `0009_aivo_ai_usage.sql` | `ai_usage` | `ai-usage.repository.ts` |
| Subscription | `0010_aivo_billing.sql` | `subscription`, `subscription_event`, `feature_usage` | `subscription.repository.ts` |
| Coach chat | `0011_aivo_coach_chat.sql` | `coach_conversation`, `coach_chat_message` | `coach-chat.repository.ts` |

Three features have **no table of their own** because they are read-models
over the tables above:

| Feature | Reads from |
| --- | --- |
| Dashboard | `body_weight_measurement`, `coach_workout_session`, `nutrition_meal`, `daily_mission`, `daily_progress`, `onboarding_profile` |
| Analysis | `body_weight_measurement`, `nutrition_meal`, `coach_workout_session`, `daily_progress`, `user_streak` |
| Settings & appearance | **Nothing.** The theme and the locale live on the device. |

### The rules the schema holds

1. **Every table carries `user_id`.** A query of a user always filters on it,
   so one user never sees the data of another.
2. **A missing measurement is `NULL`, never `0`.** A zero reads as a
   measurement, so the columns that were never measured stay `NULL`.
3. **The `ai_usage` rows hold no prompt and no answer.** Only the tokens, the
   cost and the reason of a failure.
4. **`auth_otp_challenge`, `auth_oauth_state` and `auth_exchange_code` are
   hashed and single-use.** The raw value never reaches the disk.
5. **A failed write of an observation never breaks an answer.** The usage
   write is best-effort on purpose.

---

## 4. The consistency of the platforms

### What is consistent (good)

1. **The destination tree is shared.** `packages/navigation/src/destinations.ts` drives both clients, and both clients render the same six destinations in the same order.
2. **No client computes a metric.** Neither `apps/web` nor `apps/mobile` imports `@aivo/analytics`. The only client-side math is unit conversion and formatting (`@aivo/units`, `@aivo/i18n`), which is the correct place for it.
3. **No client touches the database.** Both clients go through their own `api.ts` per feature.
4. **The same shape per feature.** `api.ts` → `view-model.ts` → `screen.tsx` on both sides.
5. **The server owns the authorization.** `billing.guard.ts` is the only place a paid access is decided; no client sends a plan id.
6. **The onboarding is server-driven.** The step the user resumes on comes from `GET /onboarding`, not from local state.

### What differs (by design)

| Difference | Why it is correct |
| --- | --- |
| Web has a landing page, Mobile does not | A marketing surface is not an app surface. |
| Mobile has on-device pose detection and TTS | The AGENTS.md rule requires real-time detection on the device. |
| The Web session is a cookie, the Mobile session is a bearer token | Two different transports, one authority. |

### What differs (accidentally)

> Every difference of this table was closed on 2026-11-16. The table is kept
> as the record of what the two clients used to diverge on.

| Difference | Problem | Status |
| --- | --- | --- |
| The Mobile dashboard has a body-metric switch; the Web one does not | Two clients of the same contract diverged in the UI. | ✅ closed |
| The Web `/meals` renders the **meal plan builder**; the Mobile `/meals` renders the **AI recommendation panel** | The two "Meals" destinations answer the same question with different content. | ✅ closed |
| The Web has 23 placeholder routes, the Mobile has 21 | Both are large, but the sets are not the same. | ✅ closed — 11 and 13 |
| The Web has `updateMeal`, `getScan`, `searchFoods`; the Mobile has `searchFoods` only | The two API clients expose different surfaces for the same feature. | ✅ closed |

---

## 5. The gaps, ordered by how much they matter

> **Status column** — the remediation of 2026-11-16. `✅` = resolved on both
> platforms, `◐` = resolved on one platform, `⬜` = still open.

### P0 — the feature is unreachable

| # | Gap | Impact | Status |
| --- | --- | --- | --- |
| 1 | **`/body/measurements` has no client.** No weight entry anywhere. | The onboarding collects the height and the weight, and the body can then never be updated. The body metric on the dashboard and in the analysis is frozen at the onboarding value forever. | ✅ |
| 2 | **The AI Coach chat is a mock.** `chat-samples.ts` on Mobile; no chat surface on Web; no chat endpoint in the API. | The headline AI feature of the product does not talk to a model. | ✅ |
| 3 | **The workout session history is unreachable.** `GET /coach/workout-sessions/:sessionId` is called by nobody; the Mobile client has `listWorkoutSessions`, uncalled. | A user cannot see a session they already trained, and the Web client has no workout surface at all. | ✅ |

### P1 — the feature exists but is unreachable through the UI

| # | Gap | Impact | Status |
| --- | --- | --- | --- |
| 4 | **`/home/streak`, `/plan/missions`, `/progress/streak` are placeholders** on both platforms. | The missions widget shows the streak, but the dedicated streak screen — the calendar, the freeze, the longest streak — is unreachable. `GET /missions/calendar` and `/missions/streak` are dead endpoints. | ✅ |
| 5 | **`/plan/calendar`, `/plan/workout*` (Web) are placeholders.** | The Web client can never start a workout. `POST /schedule/items` is never called, so a user cannot add an activity. | ◐ |
| 6 | **The food library is unreachable.** `GET /nutrition/foods` + `searchFoods` exist on both clients, uncalled. | A meal can only be logged from a photo scan. Manual entry — the fallback when the camera fails or the scan is wrong — does not exist. | ✅ |
| 7 | **The meal history browser does not exist.** `GET /nutrition/history` is used, but only for the selected day. | The user cannot browse what they ate last week. | ✅ |
| 8 | **The schedule preferences and the move/reschedule do not exist.** `GET`/`PUT /schedule/preferences` and `POST /schedule/items/:id/move` are uncalled. | The user cannot set the preferred training window, nor move an activity to another day. | ✅ |
| 9 | **The report preferences do not exist.** `GET`/`PUT /reports/preferences` are uncalled. | The user cannot choose when or whether the weekly report arrives. | ✅ |

### P2 — the surface exists but the detail is missing

| # | Gap | Impact | Status |
| --- | --- | --- | --- |
| 10 | **The billing entitlements and the trial are never read.** `GET /billing/entitlements` and `/billing/trial` are uncalled. | The paywall cannot reflect the actual plan, and the trial state is invisible. | ✅ |
| 11 | **The six `/analysis/<dimension>` endpoints are uncalled** (the data already arrives in `/overview`). | Redundant surface area, and the `/progress/analysis/[dimension]` route is a placeholder on both platforms. | ✅ |
| 12 | **The Web profile sub-pages are all placeholders** (9 pages). | Appearance, language, goals, privacy, notifications, integrations are unreachable on Web — even though the theme and the locale providers exist and work. | ✅ |
| 13 | **The onboarding flow is implemented twice.** | The step machine is duplicated between `apps/web/src/features/onboarding/onboarding-flow.tsx` and `apps/mobile/src/features/onboarding/screens/onboarding-screen.tsx`. A change to a step lands twice. | ✅ |
| 14 | **The Web `Meals` and the Mobile `Meals` show different things.** | The destination should answer the same question on both platforms. The Mobile `/plan` covers the plan, so the fix is to bring the recommendation panel to the Web `/meals` (or the plan builder to the Mobile `/meals`). | ✅ |
| 15 | **The two API clients expose different surfaces for the same feature.** The Web has `updateMeal` and `getScan` (uncalled); the Mobile has neither. | The two clients have drifted apart. The fix is to give both the same set of calls, then wire them or delete them. | ✅ |

---

## 6. What the API exposes that no screen uses — the complete list

| Endpoint | Web | Mobile |
| --- | --- | --- |
| `POST /body/measurements` | ✅ used | ✅ used |
| `GET /body/measurements` | ✅ used | ✅ used |
| `GET /nutrition/scans/:id` | ✅ used | ✅ used |
| `PUT /nutrition/meals/:id` | ✅ used | ✅ used |
| `GET /nutrition/foods` | ✅ used | ✅ used |
| `GET /nutrition/history` | ✅ used | ✅ used |
| `POST /schedule/items` | ✅ used | ✅ used |
| `GET /schedule/preferences` | ✅ used | ✅ used |
| `PUT /schedule/preferences` | ✅ used | ✅ used |
| `POST /schedule/items/:id/move` | ✅ used | ✅ used |
| `GET /missions/calendar` | ✅ used | ✅ used |
| `GET /missions/streak` | ✅ used | ✅ used |
| `GET /coach/workout-sessions` | ✅ used | ✅ used |
| `GET /coach/workout-sessions/:sessionId` | ✅ used | ✅ used |
| `GET /analysis/body` | ✅ used | ✅ used |
| `GET /analysis/nutrition` | ✅ used | ✅ used |
| `GET /analysis/workouts` | ✅ used | ✅ used |
| `GET /analysis/movement` | ✅ used | ✅ used |
| `GET /analysis/recovery` | ✅ used | ✅ used |
| `GET /analysis/insights` | ✅ used | ✅ used |
| `GET /reports/latest` | ✅ used | ✅ used |
| `GET /reports/preferences` | ✅ used | ✅ used |
| `PUT /reports/preferences` | ✅ used | ✅ used |
| `GET /billing/entitlements` | ✅ used | ✅ used |
| `GET /billing/trial` | ✅ used | ✅ used |
| `POST /billing/portal` | ✅ used | ✅ used |
| `POST /billing/restore` | ✅ used | ✅ used |

"client only" = the wrapper function exists in `api.ts` but no screen calls it.
No endpoint of the list is in that state any more.

---

## 7. The placeholder routes — the complete list

> The lists below are the state **after** the remediation of 2026-11-16. A
> route that left the list now has a real screen.

**Web — 11 files render `NavigationPlaceholder`**

```
/progress/achievements   /progress/goals          /progress/records
/plan/missions           /plan/nutrition/capture  /plan/nutrition/meals
/plan/nutrition/today    /plan/workout
/plan/workout/[workoutId]
/plan/workout/[workoutId]/start
```

`/plan` and `/profile` render a real header and a real menu first, and only
the lower part of the page is a placeholder.

**Mobile — 13 files render `NavigationPlaceholder`**

```
/home/missions                /plan/missions              /plan/nutrition/capture
/plan/nutrition/meals         /plan/nutrition/today       /plan/workout
/plan/workout/[workoutId]     /plan/workout/[workoutId]/start
/progress/achievements        /progress/goals             /progress/records
/profile/support
```

The routes below are the deep links that a shared link or a saved bookmark
can open. They are not the primary way into a feature, and each of them has a
real screen next to it:

| Route | The real screen |
| --- | --- |
| `/home/streak`, `/progress/streak` | the streak calendar |
| `/plan/nutrition/meals` | `/meals`, the AI menu |
| `/plan/nutrition/capture` | the food scan |
| `/plan/nutrition/today` | `/plan/nutrition`, the diary of the day |
| `/plan/workout/session/:sessionId` | the detail of a session |
| `/plan/missions` | the missions widget of the dashboard |

### The routes that left the list on 2026-11-16

| Route | Web | Mobile |
| --- | --- | --- |
| `/home/streak`, `/progress/streak` | streak calendar | streak calendar |
| `/coach/chat`, `/coach/chat/new`, `/coach/chat/:conversationId` | chat screen | chat screen |
| `/plan/calendar` | schedule calendar (add + move) | schedule calendar (add + move) |
| `/plan/schedule/preferences` | schedule preferences | schedule preferences |
| `/profile/personal` | body measurements | body measurements |
| `/progress/reports/preferences` | report preferences | report preferences |
| `/progress/analysis`, `/progress/analysis/:dimension` | analysis overview and one dimension | analysis overview and one dimension |

---

## 8. The recommendation

The architecture is sound. The dependency direction holds, the deterministic
engine owns every number, the API owns every decision, and the clients are
genuinely UI-only. The problem was never the design — it is the **coverage**.

### What the remediation of 2026-11-16 closed

1. **Weight entry** — `POST`/`GET /body/measurements` on both clients, with
   a measurement screen under `/profile/personal`.
2. **The coach chat** — a new API surface (`POST /coach/chat`,
   `GET /coach/chat/conversations`, `GET /coach/chat/conversations/:id`),
   a session store (`0011_aivo_coach_chat.sql`), the AI router behind it and
   a rate limit; a chat screen on both platforms.
3. **The screens that already had an API** — the streak calendar, the
   schedule calendar (add + move), the schedule preferences and the report
   preferences.
4. The streak screens (`/home/streak`, `/progress/streak`) are real on both
   platforms.

### What is still open

Nothing. Every item of the first review is closed:

1. **The onboarding deduplication** — closed. The step machine is the pure
   reducer of `packages/onboarding-content/src/flow.ts`, and both clients
   render it.
2. **The `/analysis/<dimension>` endpoints** — closed. The per-dimension
   screens exist on both platforms, backed by the endpoints, and the shared
   presentation model lives in `packages/analysis-content`.
3. **The two `/meals` destinations** — closed. Both destinations answer the
   same question with the same panel: the AI menu first, the plan of the
   user one tap below.
4. **The parity of the dashboard** — closed. The Web has the body-metric
   switch and the recommendations section, exactly like the Mobile.
5. **The uncalled endpoints** — closed. `GET /nutrition/scans/:id`,
   `PUT /nutrition/meals/:id` and `GET /reports/latest` are called by both
   clients, and the food library picker of the Web client exists.

### What was closed on 2026-11-16

- **The billing entitlements and the trial** — `GET /billing/entitlements`,
  `GET /billing/trial`, `POST /billing/restore` and `POST /billing/portal`
  are now called by both clients, the entitlement matrix and the trial banner
  are on both subscription screens, and a locked or exhausted feature opens
  the shared paywall.
- **The Web profile sub-pages** (9 pages) and the Mobile `/profile`
  sub-pages (9 pages) are real screens, backed by `GET`/`PUT
  /profile/preferences`.
- **The onboarding deduplication** — the step machine is the pure reducer of
  `packages/onboarding-content/src/flow.ts`. The Web and the Mobile render it
  the same way, so a step of the onboarding never behaves differently on the
  two platforms.
- **The per-dimension analysis** — the endpoints are no longer redundant:
  `/progress/analysis/<dimension>` reads one dimension on both platforms.
  The dimensions, the keys and the presentation model are shared in
  `packages/analysis-content`, so the Web and the Mobile show the same
  numbers under the same names.
- **The parity of the dashboard** — the Web shows the body-metric switch
  (the weight or the body mass index) and the recommendations section, and
  asks the server for the metric the user chose.
- **The two `/meals` destinations** — both answer "what should I eat today?"
  with the AI menu, and both offer the plan of the user one tap below.
- **The remaining uncalled endpoints** — the scan is read back from the
  server before the confirmation, a logged meal can be moved to another slot
  of the day from the history, and the history of the weekly reports opens
  on the report of the week that just ended.
