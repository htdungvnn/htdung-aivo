# Daily Missions & Streak — Implementation Notes

> Feature: Daily Missions & Streak
> Specification: [`docs/features/daily-missions-streak.md`](../features/daily-missions-streak.md)
> Plan: [`docs/plans/2026-11-14-daily-missions-streak.md`](../plans/2026-11-14-daily-missions-streak.md)
> Status: Implemented (Phase 1 / MVP)

This document records how the Daily Missions & Streak feature was built, where
the implementation lives and every place where the implementation deviates
from the specification.

---

## 1. What was built

Phase 1 of the specification: daily missions, mission progress, XP, the daily
goal, the current and longest streak, the streak calendar, the streak freeze,
the dashboard widget and the levels.

Every number is calculated by deterministic code. The AI Coach may explain a
mission afterwards, but it never produces an XP value, never completes a
mission and never changes a streak.

### 1.1 The layers

```text
apps/mobile ─┐
              ├──> apps/api ──> packages/analytics ──> packages/types
apps/web ────┘         │                  │
                        │                  └──> packages/validation
                        └──> apps/api/src/db (D1)
```

| Layer | Package | Responsibility |
| ----- | ------- | -------------- |
| Contracts | `packages/types/src/missions.ts` | The shared shapes of the missions and the streak. |
| Validation | `packages/validation/src/missions.ts` | The shared request validation of the queries. |
| Calculation | `packages/analytics/src/missions.ts` | The pure engine: missions, XP, goal, streak, freeze, calendar, levels. |
| Persistence | `apps/api/src/db/repositories/mission.repository.ts` | The missions, the daily progress and the streak. |
| API | `apps/api/src/features/missions/*` | The endpoints that settle the days and assemble the answers. |
| Web | `apps/web/src/features/missions/*` | The dashboard widget. |
| Mobile | `apps/mobile/src/features/missions/*` | The dashboard widget and its hook. |
| Copy | `packages/i18n/src/dictionaries/missions.ts` | The words of the feature, in `vi` and `en`. |

---

## 2. The engine

`packages/analytics/src/missions.ts` is a pure module. It has no dependency on
the database, on the API or on a model, and every function is a pure function
of its arguments.

| Function | Responsibility |
| -------- | -------------- |
| `generateMissions` | Builds the missions of a day from the plan, the goal and the recovery. |
| `evaluateMissions` | Updates the value and the status of every mission from the recorded data. |
| `summarizeProgress` | Computes the XP of the day, the required XP of the daily goal and the perfect day. |
| `settleDay` | Applies the outcome of one day to the streak, the freezes and the lifetime XP. |
| `levelForXp` | Derives the level of the user from the lifetime XP. |
| `streakMilestones` | Splits the milestones of the streak into reached and next. |
| `buildStreakCalendar` | Renders the days of the calendar with their state. |

### 2.1 The rules the engine follows

- **The goal never asks for every mission.** The required XP is a share of the
  XP the day offers (`DAILY_GOAL_SHARE = 0.5`), with a floor of 10 XP. A
  single impossible mission can therefore never break a streak.
- **A rest day is a healthy day.** The rules declare which days they apply to
  (`ANY`, `TRAINING`, `REST`). A rest day carries the recovery missions
  (`REST_DAY`, `MOBILITY`) instead of the workout ones, so following the plan
  keeps the streak. §10.
- **Missing data stays missing.** A value that is `null` means "not recorded",
  never "zero". A mission whose data does not exist yet stays `PENDING`: it is
  never failed before the day ended.
- **A verified mission is never completed by hand.** Only the missions whose
  source is the user (`manual: true`) accept a manual completion, so a user
  cannot claim a step count they never walked. §20.
- **The budget of the day protects a new user.** The missions of the day are
  cut to the budget of the experience of the user (4 / 5 / 6). The missions
  that are cut are the ones with the lowest priority, so the habits of the day
  survive. §25.
- **The id of a mission is derived from the day.** `userId:date:kind` makes
  the generation of a day idempotent: the same day always produces the same
  missions.

### 2.2 The XP of a day

| Source | XP |
| ------ | -- |
| An easy mission | 10 |
| A medium mission | 20 |
| A hard mission | 40 |
| The daily goal | +20 |
| A perfect day | +50 |

The XP represents the consistency and the participation. It never represents
the calories burned and never represents the fitness ability. §16.

---

## 3. The persistence

The migration `apps/api/migrations/0006_aivo_missions.sql` creates three
tables.

| Table | Content |
| ----- | ------- |
| `daily_mission` | The missions of a day, their target, their value, their status and their XP. |
| `daily_progress` | The XP of a day, the required XP, the goal, the perfect day and the protection. |
| `user_streak` | The current streak, the longest streak, the freezes, the successful days, the perfect days and the lifetime XP. |

A day is identified by its local date (`YYYY-MM-DD`) in the timezone of the
user, never by the date of the server. The tables are sensitive wellness
data: they are never written to the logs and they never leave the API.

---

## 4. The API

The routes are mounted at the root of the Worker, under `/missions`.

| Method | Path | Answer |
| ------ | ---- | ------ |
| `GET` | `/missions/today` | The missions of the day, the progress and the streak. |
| `GET` | `/missions/calendar` | The days of the calendar of the streak. |
| `GET` | `/missions/streak` | The streak, the milestones and the level. |
| `POST` | `/missions/:id/complete` | The completion of a mission the user can complete by hand. |

Every route authenticates the caller and derives the user from the server-side
session. Every query of the repository is scoped by that user, so two users
never see each other's missions.

### 4.1 The settlement of a day

A day is settled when it ended and it was never settled before. There is no
scheduled job: the settlement runs on the read of `/missions/today`,
`/missions/calendar` and `/missions/streak`.

```text
lastEvaluatedDate ──▶ every day until yesterday
                          │
                          ▼
              generate → evaluate → summarize
                          │
                          ▼
                     settleDay → streak
```

The settlement reads the meals, the sessions and the measurements of that day,
so a user who trained and logged meals without opening the app still gets
credit. §28.

The settlement never walks the whole history: it only evaluates the days that
ended since the last evaluation, bounded by `MISSIONS_SETTLEMENT_LOOKBACK_DAYS`.

### 4.2 The configuration

| Variable | Default | Purpose |
| -------- | ------- | ------- |
| `MISSIONS_DEFAULT_TIMEZONE` | `Asia/Ho_Chi_Minh` | The timezone used when the client sends none. |
| `MISSIONS_SETTLEMENT_LOOKBACK_DAYS` | `60` | The bound of the settlement. |
| `MISSIONS_CALENDAR_MONTHS_BACK` | `12` | The months the calendar shows before the current one. |

---

## 5. The clients

### 5.1 The web widget

`apps/web/src/features/missions/missions-widget.tsx` is rendered at the top of
the dashboard. It shows the streak, the progress towards the daily goal, the
missions and the XP of each of them.

The progress is a row of segments, one per mission, so a user sees how many
missions are left instead of reading a percentage. The widget has a loading
state, an empty state, an error state with a retry and a pending state on the
button of a manual completion.

### 5.2 The mobile widget

`apps/mobile/src/features/missions/components/missions-widget.tsx` is
rendered at the top of the dashboard content. The loading, the empty and the
error states live in the hook `apps/mobile/src/features/missions/hooks/use-missions.ts`,
so the screen stays thin.

Both clients send the timezone of their own calendar as the `tz` query
parameter, so the server buckets the days the way the user sees them. §24.

Neither client calculates a number: the XP, the goal, the streak and the state
of a mission all come from the server.

---

## 6. The localization

The server sends the `kind` of a mission, its numbers and its unit. The
dictionary turns them into a sentence in the language of the visitor, so the
copy of a mission exists in exactly one place.

The copy celebrates the consistency and never shames the user: a missed day
is a day that is missed, not a failure. The copy of the freeze offers the
recovery instead of the accusation. §28.

---

## 7. The tests

| Suite | Location |
| ----- | -------- |
| Engine | `packages/analytics/src/missions.test.ts` |
| API | `apps/api/src/features/missions/missions.routes.test.ts` |
| Web | `apps/web/src/features/missions/missions-widget.test.tsx` |
| OpenAPI | `apps/api/src/openapi/document.test.ts` |

The engine suite covers the generation, the substitution of the workout by the
recovery missions on a rest day, the budget of the day, the safety of the
manual completion, the thresholds of the goal, the settlement of the streak,
the freezes, the levels, the milestones and the rendering of the calendar.

---

## 8. The deviations from the specification

Every deviation below is deliberate. The specification is the contract of the
product, so a deviation has to be visible.

### 8.1 The route prefix is `/missions`

The API is mounted at the root of the Worker, so the routes are
`/missions/*`. The clients build the url from `API_BASE_URL`, so the prefix
never appears in the clients.

### 8.2 The timezone travels with the request

The specification buckets the days in the timezone of the user. AIVO does not
store a timezone yet, so the client sends its own timezone as the `tz` query
parameter and the server never uses its own timezone.

### 8.3 A day is settled when the user comes back

The specification settles a day at the end of the local day of the user.
AIVO has no scheduled job yet, so the settlement runs on the read of the
endpoints and evaluates every day that ended and was not evaluated yet. The
result is the same, and the user who did not open the app still gets credit
for the day they trained. §28.

### 8.4 The step mission is not generated

The specification lists the step missions. AIVO has no source of steps yet, so
a step mission would ask for a number nobody can produce and it would silently
fail every day. The mission exists in the engine and is generated as soon as a
source of steps is connected. The same rule applies to the sleep mission. §20.

### 8.5 The levels and the perfect days are counted but not celebrated

The specification puts the levels in Phase 2. The engine computes the level
from the lifetime XP and the perfect days are counted, so the data exists for
the celebration of Phase 2 without a migration of the history.

### 8.6 The notifications are not part of this implementation

The specification puts the basic notifications in Phase 1. AIVO has no push
infrastructure yet. The API exposes the state a notification needs (the
streak, the remaining missions, the XP of the day) and the copy of the
reminder lives in the dictionary. §27, §31.

### 8.7 The weekly quests, the achievements, the challenges and the adaptive difficulty are Phase 2

The missions of the day are cut to a fixed budget of the experience of the
user. The adaptive difficulty and the weekly quests are not part of this
implementation. §26, §31.

### 8.8 The milestones are computed, not celebrated

The engine returns the milestones that were reached and the next one, so the
client can celebrate them. The celebration screen itself is not part of this
implementation. §14.

### 8.9 The streak is a count (2026-11-17)

At the request of the product owner the streak is shown as a number with a
small unit ("0 ngày liên tiếp") on the Mobile streak card, the Web missions
widget and the Web streak screen, instead of a sentence in capitals with an
emoji ("🔥 BẮT ĐẦU CHUỖI NGÀY"). The copy of `missions.streak*` is in sentence
case without an emoji in both languages (`streak-card.test.ts`). The number
is still the `currentStreak` of the server.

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

## Gap to the daily goal (2026-11 review fix)

The widgets said "Còn N nhiệm vụ" with N = every pending mission, although the
goal is half of the XP of the day. `dailyGoalGap` in
`packages/analytics/src/missions.ts` now computes the mission XP still missing
(`remainingXp`) and the fewest pending missions that cover it, largest reward
first (`missionsNeeded`, `null` when the pending missions cannot cover it).
The service adds both fields to the `progress` of `GET /missions/today` and
`POST /missions/:id/complete`; they are optional in `DailyProgress`, so older
clients keep working. The copy is `missions.goal.xpLeft` /
`missions.goal.xpLeftMissions`; `missions.goal.missionsLeft` no longer claims
that every pending mission is needed.

## Sharing the streak (2026-11-19)

The specification has no share requirement, so this is an addition. It brings friends of a user to AIVO.

- The streak screen of both clients offers "Chia sẻ chuỗi ngày" once the current streak is at least one day.
- The message holds the length of the streak and the public link `shareLink("streak")` of `@aivo/navigation`, which points at the home page with `utm_source=share&utm_medium=streak`. It holds no weight, no calorie and no other health value, per `legal.md` §43.
- Web: `apps/web/src/features/missions/streak-screen.tsx` uses `navigator.share` when the browser has it and copies the message otherwise. Closing the share sheet is not reported as a failure. Tests: `apps/web/src/features/missions/streak-screen.test.tsx`.
- Mobile: `apps/mobile/src/features/missions/screens/streak-screen.tsx` uses the `Share` API of React Native, so no native dependency and no new build is needed.
