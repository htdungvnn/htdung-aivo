# Mobile UI improvement plan

> Date: 2026-11-17
> Scope: `apps/mobile`
> Basis: a read of the source of the Mobile app (routes, shared components, and
> the Home, Plan, Meals, Coach, Profile, Login, Dashboard and Nutrition screens).
> Nothing was run: no simulator, no device, no screenshot. Every finding below
> comes from reading code. Items marked **(verify)** need a run on a device
> before they are treated as confirmed.

Specifications: `docs/features/ui-ux.md`, `navigation.md`, `subscription.md`,
`dashboard.md`, `coach-ai.md`. Skills to use when executing: `expo-ui`,
`expo-design-system`, `expo-router`, `frontend-design`.

---

## 1. What the app is today

- Expo SDK 58, React Native 0.88, Expo Router, `NativeTabs`.
- 69 route files. 11 of them render `NavigationPlaceholder`.
- Shared primitives exist: `Button`, `Panel`, `ScreenHeader`, `ErrorState`,
  `EmptyState`, `Paywall`, `AivoText`, `AivoInput`.
- Screens still carry their own copies of colors, spacing and type
  (`useNutritionColors`, `useCoachColors`, `useDashboardColors`, per-feature
  `scale.ts` and `typography.tsx`).

---

## 2. Findings

Severity: **P0** wrong or broken for the user, **P1** inconsistent or
missing state, **P2** polish.

### 2.1 Navigation and structure

| # | Sev | Finding |
| - | --- | ------- |
| N1 | P0 | Eleven routes are placeholders: `home/missions`, `plan/missions`, `plan/nutrition/{capture,today,meals}`, `plan/workout/[workoutId]` and `.../start`, `progress/{records,achievements,goals}`, `profile/support`. The Plan screen links to `/plan/missions`, so a core row opens a "coming soon" page although the missions API, `MissionsWidget` and `StreakScreen` exist. |
| N2 | P1 | The tab bar has six tabs (Home, Plan, Coach, Meals, Progress, Profile). The implementation notes and the `AppTabs` comment say five. **(verify)** iOS folds a sixth tab into "More", and Material navigation bars are designed for 3 to 5 items. |
| N3 | P1 | The same screen is reachable from several places: `home/streak` and `progress/streak` render `StreakScreen`; `coach` and `coach/chat` render `CoachChatScreen`; `progress/analysis` renders `DashboardScreen` while `progress/index` renders `AnalysisScreen`. The meal plan is reached through `/meals`, `/plan/nutrition/meal-plan` and a CTA that points to the tab. Users and tests cannot tell which is canonical. |
| N4 | P1 | The workout home (`CoachHomeScreen`) lives at `/plan/workout`, while the Coach tab opens the chat. The "Coach" label and the workout entry point are different features under one name. |
| N5 | P2 | `(tabs)/index.tsx`, `profile/settings.tsx`, `profile/appearance` and `profile/language` overlap: appearance and language open the same `SettingsScreen`. |

### 2.2 Screens

| # | Sev | Screen | Finding |
| - | --- | ------ | ------- |
| S1 | P0 | Profile | Every row of `PROFILE_SECTIONS` draws a `chevron-forward` as its own icon, then a second chevron at the end of the row (`rowIcon` uses `name="chevron-forward"`). The section list has no icon field. |
| S2 | P1 | Profile | Uses `ThemedText` and `ThemedView` and no `ScreenHeader`, so it is the only destination without the shared header. It shows no account identity (name or email, plan). |
| S3 | P1 | Home | Opens with two action buttons and then a dashboard of about 11 panels in one scroll. No `ScreenHeader`, no greeting. The dashboard prints its own eyebrow and title inside the content. |
| S4 | P1 | Dashboard | The loading and error branches use `styles.screen` (`flex: 1`) inside the Home `ScrollView`, so the state collapses or floats. The inline error notice is a bare `Pressable` with no retry label. |
| S5 | P1 | Dashboard | `insight.title`, `insight.message`, `recommendation.title` and `reason` are shown as the server sends them. A Vietnamese user may read English. **(verify)** against the API payload. |
| S6 | P1 | Dashboard | The period selector is `accessibilityRole="button"` inside a `tablist`. The recommendation action is a hand-made `Pressable` and not the shared `Button`. |
| S7 | P1 | Nutrition home | The error state is a title and text with no retry. The loading state is text only. Removing a meal has no confirmation and no undo. |
| S8 | P1 | Coach home | Loads through `setTimeout(..., 0)` inside an effect. The error banner has no retry. |
| S9 | P2 | Login | Both provider buttons show `loading` at the same time. The email field restyles `AivoInput` by hand. The label uses a literal `fontSize: 14`. |
| S10 | P2 | `Paywall` | `borderRadius: 24` and `padding: 20` are literals, against the rule of using tokens. |

### 2.3 Cross-cutting

| # | Sev | Finding |
| - | --- | ------- |
| X1 | P1 | No `RefreshControl` in the app. A user cannot pull to refresh the dashboard, the diary, the schedule or the reports. |
| X2 | P1 | Paywall handling is only on the meal plan screen. Coach chat, scan, recommendations, schedule AI and the weekly report show the generic error for `BILLING_FEATURE_LOCKED` and `BILLING_QUOTA_EXCEEDED`. (Same finding as the API/UI review.) |
| X3 | P1 | No reduced-motion handling anywhere (no `useReducedMotion` or `reduceMotion`), while the Home mark is animated. |
| X4 | P1 | No offline signal. Only the coach files mention offline. The state list of `AGENTS.md` requires offline, partial data and background to foreground. |
| X5 | P1 | 188 literal `fontSize` values remain although `Typography` roles exist (examples: nutrition `calorieValue` 40, dashboard `scoreValue` 48, many `14` and `16`). Per-feature color hooks duplicate `paletteFor`. |
| X6 | P2 | Hardcoded colors outside the palette are limited to the workout camera overlay (`#FFFFFF`, `rgba(0,0,0,0.42)`) and the summary video (`#000000`). Acceptable on live video, but they should be named constants. |
| X7 | P2 | Only two files use `FlatList`/`FlashList`; 35 use `ScrollView`. Long lists (meal history, food library, session history, reports) may render every row. **(verify)** list lengths. |
| X8 | P2 | Strong points to keep: touch targets of 44 points in `Button` and `ScreenHeader`, `accessibilityLabel` coverage (174 labels or roles against 96 pressables), keyboard avoidance on the forms, no `console.*` calls, no TODO markers. |

---

## 3. Plan

Each phase ships on its own, in order. Every step follows the workflow of
`AGENTS.md`: test first where practical, then the smallest change, then verify.

### Phase 1: Fix what is wrong (P0, small, low risk)

1. **S1 Profile icons.** Add an `icon` to `ProfileSection` in
   `packages/settings-content` (shared with the Web profile, which can ignore
   it) and render it in the row. Test: every section has an icon and none is
   `chevron-forward`.
2. **N1 Missions route.** Point `/plan/missions` and `/home/missions` to a real
   screen: the missions list built from `MissionsWidget` and `StreakCard`
   (`GET /missions/today`, `/calendar`, `/streak`). Test: no route in the Plan
   sections renders `NavigationPlaceholder`.
3. **N1 Remaining placeholders.** For each of the other nine, either remove the
   link that reaches it or hide the route until the feature exists. Decision
   needed from the product owner (see section 5).

### Phase 2: One shell for every screen (P1)

1. **S2, S3.** Move Profile and Home onto `ScreenHeader`. Add the account row
   (email, plan name from `GET /billing/subscription`) to Profile. Home gets a
   greeting header and drops the duplicated dashboard title.
2. **S4.** Give `DashboardContent` a content-level loading and error state that
   does not use `flex: 1`. Use the shared `ErrorState` with a retry for the
   inline notice.
3. **S6, S7, S8, S10.** Replace the hand-made buttons, error blocks and the
   `setTimeout` load with `Button`, `ErrorState` and a normal effect. Add a
   confirmation step for removing a meal. Replace the literals in `Paywall`.
4. **X1.** Add `RefreshControl` to Home, Plan, Meals, Nutrition, Schedule,
   Progress and Reports, wired to each hook's `reload`.

### Phase 3: Paywall and states (P1)

1. **X2.** Add one `usePaywallError` hook for the mobile app. It maps
   `BILLING_FEATURE_LOCKED` and `BILLING_QUOTA_EXCEEDED` to the existing
   `Paywall` component. Wire it into coach chat, scan, recommendations,
   schedule AI and the weekly report. Test each guarded call with a 402 and a
   403 response.
2. **X4.** Add `expo-network` (install with `npx expo install`) and a small
   offline banner at the tab layout. Screens keep their last data and show the
   banner instead of an error.
3. **X3.** Read `AccessibilityInfo.isReduceMotionEnabled` in the animated mark
   and in the chart transitions. Skip the animation when it is on.

### Phase 4: Navigation clean-up (P1, needs a decision)

1. **N2.** Decide the tab set. Proposal: five tabs, Home, Plan, Coach, Progress,
   Profile, with Meals moved under Plan (its screens already live under
   `plan/nutrition`). **(verify)** the behavior of six tabs on one iOS and one
   Android device first.
2. **N3, N4.** Choose one canonical route for each duplicated screen, redirect
   the others with Expo Router `Redirect`, and rename the workout entry so it
   is not called "Coach".
3. Update `docs/features/navigation-implementation.md` with the new tree.

### Phase 5: Design system convergence (P2, incremental)

1. **X5.** Remove the per-feature color hooks one feature at a time, in this
   order: dashboard, nutrition, coach, onboarding. Each becomes a re-export of
   `paletteFor`. Replace literal `fontSize` with `Typography` roles. Add a test
   that fails on a new literal `fontSize` in `src/features`.
2. **X7.** Move meal history, food library, session history and report list to
   `FlatList` where the data can exceed about 30 rows.
3. **S9.** Give each provider button its own loading state. Move the login
   input styling into `AivoInput` variants.

---

## 4. Verification

For every phase:

- `pnpm --filter mobile check-types`, `pnpm --filter mobile lint`,
  `pnpm --filter mobile test` (script names to confirm in `package.json`).
- Run the app on an iOS simulator and an Android emulator, in dark and light
  mode, with a small phone (iPhone SE size) and a large one.
- States to check per screen: loading, empty, error with retry, offline,
  locked, quota exceeded, permission denied (camera), token expired.
- Screen reader pass (VoiceOver and TalkBack) on Profile, Home and the paywall.
- Report in the format required by `apps/mobile` rules: skills used, type-check,
  lint, tests, iOS and Android status.

---

## 5. Questions for the product owner

1. Which of the nine remaining placeholder routes are planned for the next
   release, and which can be removed from navigation?
2. Five tabs or six? If five, which destination loses its tab?
3. Should the Coach tab open the chat (today) or the workout home?
4. Are the dashboard `insight` and `recommendation` texts localized on the
   server, or must the client map them from codes?

---

## 6. Screen review on the simulator (2026-11-17)

Run on an iPhone 16 Pro simulator (iOS 27.2), dark theme, Vietnamese, signed
in with an account that has not completed the onboarding. 42 routes were
opened by deep link and captured. Not covered yet: the light theme, the
English locale, the iPhone SE size, Android, and an onboarded account.

### 6.1 Fixed in this pass (verified on screen)

| # | Defect seen on screen | Fix |
| - | --------------------- | --- |
| R1 | Opening `/progress/analysis/<dimension>` crashed: "Cannot read property 'dimension' of undefined". Three dynamic routes read a `params` prop that Expo Router never passes. | The routes read `useLocalSearchParams`. `route-params.test.ts` fails on a `params` prop in any dynamic route. |
| R2 | Notifications rendered one letter per line; Integrations, Email and the Profile list were squeezed into a narrow centered column. | The centered content columns set `width: "100%"` before `maxWidth`. |
| R3 | The workout home, the exercise picker, the exercise guide, the weekly report list and the subscription drew their header under the status bar. | The scroll content adds `insets.top`. |
| R4 | Vietnamese capitals lost their stacked marks: "BAT ĐAU CHUOI" for "BẮT ĐẦU CHUỖI". | Large roles keep 1.3× line height; the all-caps streak headline keeps 1.5× (1.35 still clipped). Tested in `typography.test.ts`. |
| R5 | The meal history printed "TỪ {FROM} ĐẾN {TO}" above a single date, under the eyebrow "Tiến độ". | The range sentence carries both dates; the eyebrow is "Kế hoạch". |
| R6 | The workout history left the lower half of the screen black. | The canvas is painted on the scroll view. |
| R7 | The exercise picker and guide put the eyebrow under the title. | The section names are the eyebrow. |
| R8 | "Mở tuy chọn báo cáo". | "Mở tùy chọn báo cáo". |
| R9 | Profile rows drew a chevron as their icon; `/plan/missions` and `/home/missions` were placeholders. | Phase 1 (section 3). |

### 6.2 Still open, by screen

| Sev | Screen | Finding |
| --- | ------ | ------- |
| P0 | Tab bar | Six tabs, so iOS shows "More", in English, and hides Progress and Profile behind it. Confirms N2. |
| P0 | Plan today, week, calendar; Plan "kế hoạch hôm nay" | All fail with "Không tải được lịch" for this account. The cause (API error or a missing onboarding) is not diagnosed yet. A user who skipped the onboarding sees errors instead of a call to finish it. |
| P1 | Whole app, not onboarded | No screen offers a button to finish the onboarding. The missions say "Hoàn thành bài hỏi…" with no action; recommendations show "Chưa có mục tiêu dinh dưỡng." in the error color. |
| P1 | Charts (Home, Analysis) | Empty or flat series draw repeated or negative ticks: "1, 1, 0, 0, -1" and "86, 86, 85, 85". |
| P1 | Weekly report list | Two rows for the same week; the title "Your week with AIVO" is English; the dates are raw ISO. |
| P1 | Scan, recommendations, meal plan | Pushed screens with no back affordance and no `ScreenHeader`. |
| P1 | Progress | The tab root shows a back chevron; `/progress/analysis` renders the Home dashboard a second time. |
| P1 | Home, Progress | "BẢNG ĐIỀU KHIỂN" eyebrow above "Bảng điều khiển"; the missions panel stacks two eyebrows. Meals repeats its title and description inside the first panel. |
| P1 | Weight form | The date field is a free text input showing "2026-11-17T11:37". |
| P1 | Report preferences | The selected chip is barely different from the others (no border); the toggles are round check buttons, not switches. |
| P2 | Profile | The tab is titled "Cài đặt" and also holds a "Cài đặt" row. |
| P2 | Subscription | The price is printed twice ("79.000đ" and "79.000đ / tháng"). |
| P2 | Workout picker | Every exercise has the same icon. |
| P2 | Dev build | A yellow "Open debugger to view warnings" toast: the warnings are not read yet. |

## 7. Map of the Mobile UI to the API (2026-11-17)

Generated from the API clients of `apps/mobile/src/features/*/api.ts` and the
files that call them, then checked against the guards of the API.

| Tab / section | Screen or hook | Endpoint | Paywall | Notes |
| --- | --- | --- | --- | --- |
| Đăng nhập | `use-auth`, `exchange.ts` | `POST /auth/email/otp/request`, `/verify`, `/session/exchange`, `GET /auth/session`, `POST /auth/logout`, `GET /auth/oauth/:provider` | – | |
| Onboarding | `use-onboarding` | `GET/PUT /onboarding`, `POST /onboarding/dismiss`, `/complete` | – | Reopenable until completed (`resume.ts`). |
| Trang chủ · Bảng điều khiển | `use-dashboard` | `GET /dashboard` | – | Rings, macro meter, score, charts. Steps and recommendations are sent but not shown. |
| Trang chủ · Nhiệm vụ, Chuỗi ngày | `use-missions`, `use-streak` | `GET /missions/today`, `/calendar`, `/streak`, `POST /missions/:id/complete` | – | |
| Kế hoạch · Hôm nay, Tuần, Lịch | `use-schedule`, `use-schedule-calendar` | `GET /schedule/today`, `/week`, `POST/PUT /schedule/items...` | AI wording only | Fails today on the deployed Worker; fixed in the API, needs a deploy. |
| Kế hoạch · Tùy chọn lịch | `use-schedule-preferences` | `GET/PUT /schedule/preferences` | – | |
| Kế hoạch · Dinh dưỡng | `use-nutrition-diary`, `use-meal-history`, `use-food-library` | `GET /nutrition/today`, `/history`, `/foods`, `POST/PUT/DELETE /nutrition/meals` | – | |
| Kế hoạch · Quét món | `use-food-scan` | `POST /nutrition/scans`, `GET /nutrition/scans/:id` | `NUTRITION_SCAN` ✅ | Camera now asks for the camera permission. |
| Kế hoạch · Tập luyện | `coach-home-screen`, `workout-session-screen`, `use-workout-sessions` | `GET /coach/body-state`, `/coach/recommendations`, `POST/GET /coach/workout-sessions` | AI wording only | An exhausted `AI_COACH` quota now keeps the recommendations of the engine and answers `aiUnavailable: true`; it used to fail the request (fixed in `recommendation.service.ts`, needs a deploy). |
| Bữa ăn · Gợi ý AI | `meal-recommendation-panel` | `POST /nutrition/recommendations`, `POST /nutrition/meal-plans`, `POST /nutrition/meals` | `MEAL_RECOMMENDATION`, `MEAL_PLAN` ✅ | |
| Bữa ăn · Kế hoạch bữa ăn | `nutrition-meal-plan-screen` | `GET/POST /nutrition/meal-plans`, `.../replace`, `.../complete` | `MEAL_PLAN`, `MEAL_REPLACEMENT` ✅ | `GET /nutrition/meal-plans/:id` is not used by Mobile. |
| Trợ lý AI · Trò chuyện | `coach-chat-screen`, `use-coach-chat` | `POST /coach/chat`, `GET /coach/chat/conversations(/:id)` | `AI_COACH` ✅ | |
| Trợ lý AI · Phân tích | `use-analysis` | `GET /analysis/overview`, `/analysis/:dimension` | history window (server) | `getBodyAnalysis`… are exported but unused: `readAnalysisDimension` covers them. |
| Trợ lý AI · Báo cáo tuần | `use-weekly-reports`, `use-weekly-report-preferences` | `GET /reports`, `/reports/latest`, `/reports/:id`, `GET/PUT /reports/preferences` | AI wording only | Headline is English (engine). |
| Cài đặt · Cân nặng | `use-body` | `GET/POST /body/measurements` | – | |
| Cài đặt · Mục tiêu, Tùy chọn | `use-profile-preferences` | `GET/PUT /profile/preferences` | – | |
| Cài đặt · Tích hợp | `integrations-screen` | `GET /auth/identities` | – | |
| Cài đặt · Email | `email-screen` | `GET /auth/session`, `GET/PUT /reports/preferences` | – | |
| Cài đặt · Gói của bạn | `use-subscription` | `GET /billing/plans`, `/subscription`, `/entitlements`, `/usage`, `/trial`, `POST /billing/checkout`, `/portal`, `/cancel`, `/resume`, `/restore` | – | Checkout answers 501 until a provider exists. |
| Cài đặt · Thông báo, Quyền riêng tư, Giao diện, Ngôn ngữ, Giọng nói | local | – | – | Stored on the device; only the weekly report is a server setting. |

✅ = the screen now reads `BILLING_FEATURE_LOCKED` / `BILLING_QUOTA_EXCEEDED`
and shows `FeaturePaywall`. `paywall-coverage.test.ts` keeps the list.

## 8. Out of scope

New product features, payment provider work, push notifications and any change
to API contracts. The only shared-package change is the optional `icon` field
in `settings-content`.
