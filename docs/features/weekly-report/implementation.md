# Weekly Report — Implementation Notes

> Feature: Weekly Report
> Specification: [`docs/features/weekly-report/README.md`](README.md)
> Plan: [`docs/plans/2026-11-14-weekly-report.md`](../../plans/2026-11-14-weekly-report.md)
> Status: Implemented (Phase 1 / MVP)

This document records how the Weekly Report feature was built, where the
implementation lives and every place where the implementation deviates from
the specification.

---

## 1. What was built

Phase 1 of the specification: the deterministic aggregation of a completed
week, the summaries of the training, the nutrition, the activity, the
recovery, the missions and the goal, the comparison with the week before,
the AI wording, the responsive email, the email preferences, the history of
the reports and the in-app report.

### 1.1 The layers

```text
apps/mobile ─┐
              ├──> apps/api ──> packages/analytics ──> packages/types
apps/web ────┘         │                  │
                        │                  └──> packages/validation
                        ├──> packages/i18n
                        └──> apps/api/src/db (D1)
```

| Layer | Package | Responsibility |
| ----- | ------- | -------------- |
| Contracts | `packages/types/src/weekly-report.ts` | The shared shapes of the report. |
| Validation | `packages/validation/src/weekly-report.ts` | The shared request validation. |
| Calculation | `packages/analytics/src/weekly-report.ts` | The pure functions that calculate every metric. |
| Persistence | `apps/api/src/db/repositories/weekly-report.repository.ts` | The reports and the preferences. |
| API | `apps/api/src/features/weekly-report/*` | The endpoints that read and assemble the report. |
| Web | `apps/web/src/features/weekly-report/*` | The history and the report. |
| Mobile | `apps/mobile/src/features/weekly-report/*` | The history and the report. |
| Copy | `packages/i18n/src/dictionaries/weekly-report.ts` | The words of the report, in `vi` and `en`. |

### 1.2 The rule that shapes everything

**The model never produces a number of the report.** Every average, every
percentage, every streak, every difference, every goal progress and every
trend comes from the deterministic engine of `packages/analytics`. The model
receives the calculated state and rewrites the wording of the content only:
the headline, the summary, the title and the message of an insight, the
achievement, the improvement area and its suggestion. It never adds an
insight, never removes one and never changes a figure. §25, §40.4.

The engine is a pure package: it has no clock, no database, no model and no
network. Every function is a pure function of its arguments, which is what
makes a report reproducible and auditable.

---

## 2. The calculation layer

`packages/analytics/src/weekly-report.ts` holds the whole engine.

| Function | Responsibility |
| -------- | -------------- |
| `resolveWeekRange` | Resolves the week of a day in the timezone of the user. |
| `previousWeekRange` | Resolves the week before, which is the baseline of the comparison. |
| `weeklyReportWeekdays` | The seven local days of a period. |
| `buildWeeklyWorkout` | The sessions, the duration, the load and the completion. |
| `buildWeeklyProgression` | What the next week asks for each exercise of the program. |
| `buildWeeklyLoad` | The workload ratio of the training, over the 28 days. |
| `buildWeeklyNutrition` | The averages, the targets and the adherence of the calories and the protein. |
| `buildWeeklyMissions` | The missions, the perfect days, the XP and the streak. |
| `buildWeeklyActivity` | The steps, the active minutes and the active calories. |
| `buildWeeklyRecovery` | The state of the recovery, the sleep and the missing inputs. |
| `buildWeeklyGoal` | The goal of the user, seen through the week. |
| `buildWeeklyBody` | The completeness and the averages of the body measurements. |
| `buildWeeklyOverview` | The metrics of the week at a glance. |
| `buildWeeklyTrends` | The metrics that carry a comparison. |
| `buildWeeklyInsights` | The insights, built from the evidence of the metrics. |
| `buildWeeklyHighlight` | The achievement of the week. |
| `buildWeeklyImprovement` | The one improvement area of the week. |
| `buildWeeklyFocus` | The targets of the next week. |
| `buildWeeklyScore` | The consistency score and its components. |
| `buildWeeklyReport` | The whole report, assembled from the same input. |

### 2.1 The rules the layer follows

- **A week follows the timezone of the user.** The boundaries are the local
  midnight of Monday and the local second of Sunday. The server never uses
  its own timezone. §3, §40.2.
- **A missing value stays missing.** A metric that could not be calculated is
  `null` with the state `NO_DATA`. It is never replaced by a zero, and it is
  never hidden. §24, §40.3.
- **The comparison needs a baseline.** The first report of a user carries
  `isFirstReport: true` and no comparison at all: there is no week before it
  to compare with. §14, §38.
- **The comparison is against the equivalent period.** The baseline is the
  same seven local days of the week before, not a rolling window. §40.6.
- **The report is assembled from one input.** The overview, the trends, the
  insights and the score come from the same call, so they can never disagree.

### 2.2 The consistency score

The score is a coaching score against the goals of the user. It is never a
medical score and it is never compared with another user. §16, §21.

| Component | Weight |
| --------- | ------ |
| Training | 35 % |
| Nutrition | 25 % |
| Missions | 20 % |
| Recovery | 10 % |
| Activity | 10 % |

A component that could not be calculated contributes nothing, and the score
is `null` when no component could be calculated at all: the report says
"no data" instead of showing a `0` that would look like a failure.

---

## 3. The persistence

The migration `apps/api/migrations/0007_aivo_weekly_report.sql` creates two
tables.

| Table | Content |
| ----- | ------- |
| `weekly_report` | The report of a week: the metrics, the summaries, the content, the score and the state of the delivery. |
| `weekly_report_preference` | The preferences of the report: the day and the hour of the delivery, the timezone, the detail level and whether the email is enabled. |

The unique index `weekly_report_user_period_idx` on
`(user_id, period_start, period_end)` is what makes the generation
idempotent: a retry never creates a second report and never sends a second
email. §32, §40.1, §40.10.

A report is sensitive wellness data. It is never written to the logs and it
never leaves the API.

### The reads of the report are bounded (2026-11-28)

The report reads the state of the health of the user at the end of the
period: the target that was in force and the recovery of the last day. It
used to read every snapshot of the period and to pick the last one in the
memory of the Worker.

The read is now `findLastSnapshotBetween`, one row, and the index
`(user_id, computed_at DESC)` of `user_health_snapshot` answers it in one
step. The index `(user_id, date)` is no longer the answer to a query the
product runs, and `migrations/0026_aivo_index_optimisation.sql` drops it.

The index of the week of the program of the user is read with
`findOldestSession`, one row, instead of every session of the user sorted in
memory.

The moments of a range of local days are `momentWindow` of `@aivo/analytics`,
the shared window of every feature that reads days.

---

## 4. The API

The routes are mounted at the root of the Worker, under `/reports`.

| Method | Path | Answer |
| ------ | ---- | ------ |
| `GET` | `/reports` | The history of the reports, the most recent period first. |
| `GET` | `/reports/latest` | The most recent report. It is generated when it does not exist yet. |
| `GET` | `/reports/:id` | One report of the user. |
| `GET` | `/reports/preferences` | The preferences of the report. |
| `PUT` | `/reports/preferences` | The stored preferences of the report. |

Every route authenticates the caller and derives the user from the
server-side session. Every query of the repository is scoped by that user, so
two users never see each other's reports, and a report of another user is
`REPORT_NOT_FOUND` rather than a forbidden answer that would confirm that it
exists.

### 4.1 The generation

```text
GET /reports  (the history)          GET /reports/latest
      │                                       │
      ▼                                       ▼
does a report exist for the last completed week?
      │ yes                    │ no
      ▼                        ▼
return it              assemble the input from the owning domains
                               │
                               ▼
                    buildWeeklyReport (deterministic)
                               │
                               ▼
                    the model rewrites the wording (optional)
                               │
                               ▼
                    save the report (upsert on the period)
```

The history (`GET /reports`) generates the report of the last completed week
when it does not exist yet, so the screen never shows a history that misses
the week that just ended. The generation is idempotent through the unique
constraint of the period: opening the screen twice never creates two
reports. §21.

### 4.2 The decoupled delivery

The generation of a report and the delivery of its email are two separate
steps. The state of the delivery lives in `email_status`
(`NOT_SCHEDULED`, `QUEUED`, `SENDING`, `SENT`, `FAILED`, `BOUNCED`) and never
in the state of the report, so a failing delivery never loses the report and
never blocks a retry. §29, §40.9.

The email itself is rendered on the server, in the locale of the user,
because it is rendered outside of the app. It has a responsive HTML body and
a plain text fallback, and it works without JavaScript. §34.

### 4.3 The configuration

| Variable | Default | Purpose |
| -------- | ------- | ------- |
| `WEEKLY_REPORT_DEFAULT_TIMEZONE` | `Asia/Ho_Chi_Minh` | The timezone used when the client sends none. |
| `WEEKLY_REPORT_HISTORY_LIMIT` | `52` | The number of reports the history returns at most. |

The model that rewrites the wording is not named here: the report asks the
router for the `REPORT` tier of the `WEEKLY_SUMMARY` task, and the router
resolves the cheapest model that satisfies the policy. The identifiers live in
`apps/api/src/features/ai/ai-models.config.ts`.

---

## 5. The clients

### 5.1 The web client

| File | Responsibility |
| ---- | -------------- |
| `apps/web/src/features/weekly-report/api.ts` | The client of the API. |
| `apps/web/src/features/weekly-report/view-model.ts` | The presentation of a metric. |
| `apps/web/src/features/weekly-report/weekly-report-list.tsx` | The history of the reports. |
| `apps/web/src/features/weekly-report/weekly-report-screen.tsx` | The report of a week. |
| `apps/web/app/(app)/progress/reports/page.tsx` | The route of the history. |
| `apps/web/app/(app)/progress/reports/weekly/[reportId]/page.tsx` | The route of a report. |

The web app renders the sections of the specification: the overview, the goal,
the training, the nutrition, the activity, the recovery, the missions, the
achievements, the insights and the next week.

### 5.2 The mobile client

| File | Responsibility |
| ---- | -------------- |
| `apps/mobile/src/features/weekly-report/api.ts` | The client of the API. |
| `apps/mobile/src/features/weekly-report/hooks/use-weekly-reports.ts` | The loading, the empty and the error states. |
| `apps/mobile/src/features/weekly-report/screens/weekly-report-list-screen.tsx` | The history of the reports. |
| `apps/mobile/src/features/weekly-report/screens/weekly-report-screen.tsx` | The report of a week. |
| `apps/mobile/src/app/(tabs)/progress/reports/index.tsx` | The route of the history. |
| `apps/mobile/src/app/(tabs)/progress/reports/weekly/[reportId]/index.tsx` | The route of a report. |

Both clients send the timezone of their own calendar as the `tz` query
parameter, so the server buckets the days the way the user sees them. §24.

Neither client calculates a number: the averages, the adherence, the streak,
the score, the trends and the states all come from the server. The
formatting of a metric lives in `@aivo/i18n`, so the web app and the mobile
app render the same number in the same way.

---

## 6. The localization

The server sends the `kind` of an insight, of an improvement area, of a
target and of a state, with its numbers. The dictionary turns them into a
sentence in the language of the visitor, so the copy of the report exists in
exactly one place.

The copy celebrates and never shames: a light week is a light week, not a
failure. There is no "you failed this week" anywhere in the dictionary. §37.

The helpers of `packages/i18n/src/dictionaries/weekly-report.ts` map every
value the API can return onto its key, and the suite
`packages/i18n/src/dictionaries/weekly-report.test.ts` proves that every key
they build exists in both languages: a missing key would silently render the
key itself at runtime.

The email is the one exception: it is rendered on the server, so it uses the
locale of the user and its own copy.

---

## 7. The tests

| Suite | Location |
| ----- | -------- |
| Engine | `packages/analytics/src/weekly-report.test.ts` |
| API | `apps/api/src/features/weekly-report/weekly-report.routes.test.ts` |
| Copy | `packages/i18n/src/dictionaries/weekly-report.test.ts` |
| Web | `apps/web/src/features/weekly-report/weekly-report.test.tsx` |
| Mobile | `apps/mobile/src/features/weekly-report/api.test.ts` |
| OpenAPI | `apps/api/src/openapi/document.test.ts` |

The API suite covers the authentication, the timezone of the week, the
idempotent generation, the preservation of the missing data, the history, the
report by id and the preferences.

---

## 8. The deviations from the specification

Every deviation below is deliberate. The specification is the contract of the
product, so a deviation has to be visible.

### 8.1 The route prefix is `/reports`

The API is mounted at the root of the Worker, so the routes are `/reports/*`.
The clients build the url from their own base url, so the prefix never
appears in the clients.

### 8.2 The timezone travels with the request

The specification buckets the weeks in the timezone of the user. AIVO does
not store a timezone in the profile yet, so the client sends its own timezone
as the `tz` query parameter and the server never uses its own timezone. The
preferences of the report carry a timezone as well.

### 8.3 The report is generated when the user opens it

The specification delivers the report on a schedule. AIVO has no scheduled
job yet, so the report of the last completed week is generated when the user
opens the reports: the history and the latest report both generate it, and
both are idempotent through the unique constraint of the period, so a retry
never creates a second report.

### 8.4 The steps, the sleep and the active calories are not reported

AIVO has no source of steps, of sleep or of active calories yet. The metrics
of the report show `NO_DATA` instead of a zero, and the recovery lists the
inputs it could not use. The metrics exist in the engine and in the contract,
so they fill in as soon as a source is connected.

### 8.5 The push notification is Phase 2

AIVO has no push infrastructure yet. The email is the delivered channel of
Phase 1. §40.8.

### 8.6 The Next Week Focus does not feed the daily missions yet

The specification asks the targets of the next week to feed the daily
missions. The engine produces them and the report shows them, but the
generation of the missions still uses its own rules. §40.11.

### 8.7 The score is called the consistency score

The Weekly Score of the specification is the Consistency Score of the
implementation. The name says what it is: a coaching score against the
goals of the user, never a health score and never a comparison with another
user.

### 8.8 No model writes the report (2026-11-18)

By decision of the product owner the report has no AI wording. The provider
`weekly-report.ai.provider.ts`, the `REPORT.WEEKLY_SUMMARY` policy and the
metering of `AI_WEEKLY_REPORT` are removed; the stored content is the content
of the engine and `aiGeneratedAt` is always `null` (the field stays in the
contract).

### 8.9 The depth of the report (2026-11-20)

The report is not refused to the Free plan: the Free user keeps a weekly
report, because a weekly summary is what makes the user come back. The
**depth** decides how much the report holds, and it is resolved on the server
from the entitlements of the user.

| Depth | What it holds | Who reads it |
| ----- | ------------- | ------------ |
| `BASIC` | The headline, the summary, the overview, the score, the streak, the sessions and the calories. | The Free plan. |
| `FULL` | The basic report plus the insights, the achievement, the improvement area, the targets of next week, the progression of the program and the workload ratio. | Plus and Pro. |

- `WeeklyReportDepth` is the type of `packages/types/src/weekly-report.ts`.
  It is not the detail level of the email (`WeeklyReportDetailLevel`): the
  detail level says how much of the report travels by mail, the depth says
  how much the report holds.
- The engine takes the depth as an input (`WeeklyReportEngineInput.depth`).
  `buildWeeklyReport` leaves out the insights, the achievement, the
  improvement area and the focus of the next week when the depth is `BASIC`.
  The headline, the summary, the overview and the score always stay: the Free
  user keeps a real report.
- The service resolves the depth with `guard.isEnabled(userId,
  "AI_WEEKLY_REPORT")`. The guard is optional, so a service without billing
  reads the full report.
- The depth is stored in the `depth` column of `weekly_report`
  (`0020_aivo_weekly_report_depth.sql`). The reports that were written before
  the migration default to `FULL`, so no report loses anything.
- The client never chooses the depth. A `?depth=FULL` parameter is ignored.
- `AI_WEEKLY_REPORT` is a row of the pricing card again
  (`PRICING_FEATURES` of `@aivo/billing-content`), because the full report is
  exactly what the paid plan adds. The copy of the feature says "full weekly
  report" and not "AI weekly report": no model writes the report.
- Both clients show a paywall panel in place of the sections a basic report
  does not carry, so the user sees what the upgrade adds at the place where
  the value is understood.

### 8.11 The progression and the load of the week (2026-11-20)

The report carries two numbers that only a paid plan adds, because they are
the answer to "what should I do next week" and "am I training too much".

| Section | Engine | Entitlement |
| ------- | ------ | ----------- |
| `workout.progression` | `buildWeeklyProgression` → `nextWeekPrescription` of `@aivo/analytics` | `FULL` only. |
| `workout.load` | `buildWeeklyLoad` → `calculateLoadAnalytics` of `@aivo/analytics` | `FULL` only. |

- **The progression** compares the slots of the program of the user with what
  the user actually did. The engine decides `PROGRESSED`, `HELD` or
  `REDUCED` from the difficulty the user reached, and it applies the deload
  volume of the deload weeks. The rules live in
  `packages/analytics/src/strength.ts`, never in the report.
- **The load** is the acute to chronic workload ratio over the 28 days that
  precede the week. The ratio stays missing below 28 days of history: it
  would move with a single session.
- The two sections read the program of the user through the
  `ProgramService` of `apps/api/src/features/program/program.service.ts`, the
  single place that resolves the template and adapts it to the equipment, the
  duration and the recovery. The schedule of the week and the progression of
  the report therefore never disagree about the program of the user.
- The service passes `programSlots`, `slotOutcomes`, `programWeekIndex` and
  `loadDays` to the engine. Without a program the progression is empty and
  the load is missing: the report never invents a number.
- Both sections are `null` or empty in the `BASIC` depth. The Free user keeps
  the summary of the week, and the upgrade shows what it adds.

### 8.10 One report page for 7 and 30 days, Web only (2026-11-18)

`/progress/reports` is `apps/web/src/features/report/report-screen.tsx`: a
switch between the last 7 and the last 30 days, a summary table (workouts
against the plan, training time, average calories and protein against the
targets, days with logged meals, current weight and its change), four charts
(calories with the target, protein, training load, weight with the target)
and a table of every day that carries data. It reads
`GET /analysis/overview?period=7d|30d`, so every number comes from the
analysis engine and no endpoint was added. A day a series does not carry
shows a dash, never a zero. The saved weekly reports moved to
`/progress/reports/weekly`. The mobile app keeps its screens.

### 8.12 The report is described, not written (2026-11-21)

The engine used to return the sentences of the report as plain English
strings, and the clients printed them as they were. A Vietnamese user read
`"A week of 9 workouts"` under a Vietnamese title, and the same sentence
reached the web app and the email.

The report now follows the rule of the repository: **the API never returns a
user facing sentence.**

| Element | Before | Now |
| -------- | ------ | --- |
| The headline | `"A week of 9 workouts"` | `{ key: "engineCopy.headline.workouts", vars: { count: 9 } }` |
| The summary | one English string | a list of descriptors, one per part of the week |
| The title and the message of an insight | English strings | descriptors |
| The achievement and the improvement area | English strings | descriptors |
| The label of a chart series | `"Weight"` | `labelKey: "engineCopy.series.body.weight"` |

- `CopyDescriptor` is the shared shape of the sentence: the key of the
  sentence and the numbers it is based on. It lives in
  `packages/types/src/copy.ts`.
- The words live in `packages/i18n/src/dictionaries/engine-copy.ts`, in `vi`
  and in `en`. The keys are namespaced `engineCopy.*`.
- `copyText` and `copyTextList` of `@aivo/i18n` render a descriptor in the
  locale of the client. Both clients use them, so a sentence reads the same
  way in the mobile app and in the web app.
- The email is the documented exception: it is rendered on the server, outside
  of any app, so it carries its own copy (`VI_COPY` and `EN_COPY` of
  `weekly-report.email.ts`). It renders the descriptors with `copyText` and the
  locale of the user.
- A report that was stored before the change keeps its own sentence: the
  service reads it with `storedHeadline`, which wraps a legacy string in the
  descriptor of `engineCopy.headline.legacy`. No report loses its headline.
- `packages/analytics` never depends on `packages/i18n`: the engine names a
  sentence and the dictionary holds the words. The direction of the dependency
  is the one of the repository.
- The suite `apps/api/src/features/weekly-report/engine-keys.test.ts` builds a
  report and a set of insights and proves that every key they carry exists in
  both languages. The suite
  `packages/i18n/src/dictionaries/engine-copy.test.ts` proves that the two
  languages carry the same keys and the same placeholders.

---

## 9. How to verify

```bash
pnpm lint
pnpm check-types
pnpm test
pnpm build
```

The local database needs the migrations:

```bash
pnpm --filter api db:migrate:local
```
