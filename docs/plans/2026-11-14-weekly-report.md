# Weekly Report Implementation Plan

**Goal:** Implement Phase 1 (MVP) of `docs/features/weekly-report.md`: the weekly
aggregation, the workout / nutrition / mission / streak / goal summaries, the
previous-week comparison, the AI summary, the responsive email, the email
preferences, the report history and the in-app report.

**Architecture:** Every number of the report comes from one deterministic
engine, `packages/analytics/src/weekly-report.ts`. The engine is pure: no
clock, no database, no model. The API owns the persistence (`weekly_report`,
`weekly_report_preference`), assembles the report from the data of the owning
domains, lets the model rewrite the wording only, and delivers the email
through a separate step that can fail without losing the report. The Web and
the Mobile apps only render what the API returns.

**Tech Stack:** Hono 4 + Cloudflare Workers + D1 + Zod 4 + Vitest (API); plain
TypeScript + Vitest (`packages/analytics`); Next.js (Web); Expo 58 +
expo-router (Mobile); `@aivo/i18n` for the copy of the report and of the email.

**Spec:** `docs/features/weekly-report.md`

---

## Global Constraints

- The LLM MUST NOT calculate a primary metric. Every average, percentage,
  streak, difference, goal progress and trend comes from deterministic code.
  §25, §40.4.
- A week boundary follows the timezone of the user, never the timezone of the
  server. §3, §40.2.
- A missing value stays missing: `NO_DATA` is never rendered as `0`. §24,
  §40.3.
- The comparison is against the equivalent previous period, and the first
  report has no baseline at all. §14, §38.
- The report generation and the email delivery are two separate steps: a
  failing delivery never loses the report. §29, §40.9.
- One report per user and per period, enforced by a unique constraint. §32,
  §40.1, §40.10.
- The recovery is a coaching estimate, never a medical assessment, and the
  AI never diagnoses. §13, §28.
- The email is responsive, works without JavaScript and has a plain text
  fallback. §34.
- The copy celebrates and never shames: no "you failed this week". §37.
- The copy lives in `@aivo/i18n`, in Vietnamese and English. The server sends a
  kind and its numbers, never a sentence — except in the email, which is
  rendered on the server and therefore uses the locale of the user.

---

## Review Focus

1. A user who trains and logs meals without opening the app still gets a
   correct report: the report is generated from the recorded data of the days
   of the period, not from what the app saw.
2. A week that has no nutrition data shows `NO_DATA`, never `0 kcal`.
3. The first report of a user never shows a fake comparison (`NO_BASELINE`).
4. Two requests for the same period never create two reports and never send
   two emails.
5. A failing email delivery never loses the report and never blocks a retry.

---

## Task 1: Shared Contracts (`packages/types`)

**Files:**
- Create: `packages/types/src/weekly-report.ts`
- Modify: `packages/types/src/index.ts`

**Interfaces:**
- Produces: `WeeklyReportStatus`, `WeeklyReportEmailStatus`,
  `WeeklyReportDetailLevel`, `WeeklyReportSection`, `WeeklyMetricState`,
  `WeeklyTrendState`, `WeeklyMetric`, `WeeklyTrend`, `WeeklyWorkoutSummary`,
  `WeeklyNutritionSummary`, `WeeklyMissionSummary`, `WeeklyActivitySummary`,
  `WeeklyRecoverySummary`, `WeeklyGoalSummary`, `WeeklyBodySummary`,
  `WeeklyInsightKind`, `WeeklyInsight`, `WeeklyHighlightKind`,
  `WeeklyHighlight`, `WeeklyImprovementKind`, `WeeklyImprovementArea`,
  `WeeklyFocusKind`, `WeeklyFocusTarget`, `WeeklyScore`,
  `WeeklyReportContent`, `WeeklyReport`, `WeeklyReportListItem`,
  `WeeklyReportPreferences`, `WeeklyReportErrorCode`.

## Task 2: Shared Validation (`packages/validation`)

**Files:**
- Create: `packages/validation/src/weekly-report.ts`
- Modify: `packages/validation/src/index.ts`

**Interfaces:**
- Produces: `weeklyReportQuerySchema`, `weeklyReportPreferencesSchema`,
  `weeklyReportRangeSchema`.

## Task 3: The Weekly Report Engine (`packages/analytics`)

**Files:**
- Create: `packages/analytics/src/weekly-report.ts`
- Create: `packages/analytics/src/weekly-report.test.ts`
- Modify: `packages/analytics/src/index.ts`

**Interfaces:**
- Produces: `resolveWeekRange`, `previousWeekRange`, `weeklyReportWeekdays`,
  `buildWeeklyReport`, `buildWeeklyTrends`, `buildWeeklyInsights`,
  `buildWeeklyHighlight`, `buildWeeklyImprovement`, `buildWeeklyFocus`,
  `buildWeeklyScore`, `WEEKLY_INSIGHT_PRIORITIES`, `WEEKLY_SCORE_WEIGHTS`.

## Task 4: The Persistence (`apps/api`)

**Files:**
- Create: `apps/api/migrations/0007_aivo_weekly_report.sql`
- Modify: `apps/api/src/db/types.ts`
- Create: `apps/api/src/db/repositories/weekly-report.repository.ts`
- Modify: `apps/api/test/fakes/memory.ts`

**Interfaces:**
- Produces: `WeeklyReportRepository`, `WeeklyReportRow`,
  `WeeklyReportPreferenceRow`, `SaveWeeklyReportInput`,
  `SaveWeeklyReportPreferenceInput`.

## Task 5: The API Feature (`apps/api`)

**Files:**
- Create: `apps/api/src/features/weekly-report/weekly-report.config.ts`
- Create: `apps/api/src/features/weekly-report/weekly-report.errors.ts`
- Create: `apps/api/src/features/weekly-report/weekly-report.schemas.ts`
- Create: `apps/api/src/features/weekly-report/weekly-report.service.ts`
- Create: `apps/api/src/features/weekly-report/weekly-report.ai.provider.ts`
- Create: `apps/api/src/features/weekly-report/weekly-report.email.ts`
- Create: `apps/api/src/features/weekly-report/weekly-report.routes.ts`
- Create: `apps/api/src/features/weekly-report/weekly-report.routes.test.ts`
- Modify: `apps/api/src/index.ts`
- Modify: `apps/api/src/openapi/document.ts`
- Modify: `apps/api/src/middleware/error.middleware.ts`

**Interfaces:**
- Produces: `GET /reports`, `GET /reports/latest`, `GET /reports/:id`,
  `GET /reports/preferences`, `PUT /reports/preferences`.

## Task 6: The Copy (`packages/i18n`)

**Files:**
- Create: `packages/i18n/src/dictionaries/weekly-report.ts`
- Modify: `packages/i18n/src/dictionaries/index.ts`

## Task 7: The Web Client (`apps/web`)

**Files:**
- Create: `apps/web/src/features/weekly-report/api.ts`
- Create: `apps/web/src/features/weekly-report/weekly-report-list.tsx`
- Create: `apps/web/src/features/weekly-report/weekly-report-screen.tsx`
- Modify: `apps/web/app/(app)/progress/reports/page.tsx`
- Modify: `apps/web/app/(app)/progress/reports/weekly/[reportId]/page.tsx`
- Modify: `packages/navigation/src/routes.ts`

## Task 8: The Mobile Client (`apps/mobile`)

**Files:**
- Create: `apps/mobile/src/features/weekly-report/api.ts`
- Create: `apps/mobile/src/features/weekly-report/hooks/use-weekly-reports.ts`
- Create: `apps/mobile/src/features/weekly-report/screens/weekly-report-list-screen.tsx`
- Create: `apps/mobile/src/features/weekly-report/screens/weekly-report-screen.tsx`
- Modify: `apps/mobile/src/app/(tabs)/progress/reports/index.tsx`
- Modify: `apps/mobile/src/app/(tabs)/progress/reports/weekly/[reportId]/index.tsx`

## Task 9: Documentation

**Files:**
- Create: `docs/features/weekly-report-implementation.md`

---

## Deviations From The Spec To Record

1. The base path of the API is `/reports`, because every route of the API is
   mounted at the root of the Worker.
2. The timezone travels with the request (`?tz=`) and is stored with the
   preferences of the user, because AIVO does not store a timezone in the
   profile yet.
3. The generation of a report happens when the user opens their reports, and
   the delivery of the email is a separate step. The generation is idempotent
   through the unique constraint of the period, so a retry never creates a
   second report.
4. The steps, the sleep and the active calories are not reported: AIVO has no
   source for them yet. The metrics show `NO_DATA` instead of a zero.
5. The push notification is Phase 2: AIVO has no push infrastructure yet.
6. The Weekly Score is the Consistency Score of the specification, and it is
   never compared with another user.
