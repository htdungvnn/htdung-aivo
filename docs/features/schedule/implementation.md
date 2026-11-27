# Schedule — Implementation Notes

> Feature: Schedule
> Specification: [`docs/features/schedule/README.md`](README.md)
> Status: Implemented (Phase 1 / MVP)

This document records how the Schedule feature was built, where the
implementation lives and every place where the implementation deviates from
the specification.

---

## 1. What was built

Phase 1 of the specification: the deterministic planning of a day and of a
week, the availability and the preferences of the user, the conflicts of a
day, the lifecycle of an activity, the partial replanning of a single
activity, the AI wording of the explanations and the screens of the day and
of the week.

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
| Contracts | `packages/types/src/schedule.ts` | The shared shapes of the schedule. |
| Validation | `packages/validation/src/schedule.ts` | The shared request validation. |
| Calculation | `packages/analytics/src/schedule.ts` | The pure functions that place every activity. |
| Persistence | `apps/api/src/db/repositories/schedule.repository.ts` | The activities and the preferences. |
| API | `apps/api/src/features/schedule/*` | The endpoints that plan the day and manage the activities. |
| Web | `apps/web/src/features/schedule/*` | The day and the week. |
| Mobile | `apps/mobile/src/features/schedule/*` | The day and the week. |
| Copy | `packages/i18n/src/dictionaries/schedule.ts` | The words of the schedule, in `vi` and `en`. |

### 1.2 The rule that shapes everything

**The model never places an activity.** Every time, every duration, every
day and every conflict comes from the deterministic engine of
`packages/analytics`. The model receives the calculated state and rewrites
the wording of an explanation only. It never adds an activity, never removes
one and never changes a number. §9, §10, §33, §34.

The engine is a pure package: it has no clock, no database, no model and no
network. Every function is a pure function of its arguments, which is what
makes a plan reproducible and auditable.

---

## 2. The planning engine

`packages/analytics/src/schedule.ts` holds the whole engine.

| Function | Responsibility |
| -------- | -------------- |
| `parseScheduleTime` / `formatScheduleTime` | Read and write a local time of the user, as `HH:mm`. |
| `distributeTrainingDays` | Spread the sessions of the week over the days the user is free, around the rest day. |
| `preferredWindow` | Pick the window that matches the preferred moment of the user. |
| `findAvailableSlot` | Find the first free window that fits a duration, skipping the busy moments. |
| `detectConflicts` | Find the overlaps of a day, with the support of the midnight. |
| `buildDayPlan` | Assemble the whole day: the meals, the training, the recovery, the movement, the sleep and the hydration. |
| `settleMissedItems` | Mark the activities whose moment passed as missed. |
| `summarizeScheduleDay` | Count the activities, the done ones, the missed ones and the minutes of training. |
| `weekdayOf` / `weekDays` | The day of the week and the seven days of a week. |
| `expandSlot` | Normalize a window into the segments of the day, so a slot that crosses the midnight is handled. |

### 2.1 The rules the layer follows

- **A day follows the timezone of the user.** The engine works with the
  local times of the user and never converts them. The server buckets the
  days with the timezone the client sends. §6, §40.
- **The meals are never moved.** The meals sit at the times of the user:
  eating at another hour than the body expects is a change the user never
  asked for.
- **The rigid activities come first.** The meals, the training and the sleep
  are placed before the flexible ones, so a hydration reminder never takes
  the place of a session.
- **The training respects the recovery.** A low recovery shortens the
  session and changes the reason of the activity, so the user is told why
  the day is lighter instead of being told nothing. §21.
- **A locked activity never moves.** The engine reads the locked activities
  of the user before it builds the day, and it never places an activity on
  top of them. §28.
- **A missing measurement is a neutral state.** A user without a session has
  the state `MODERATE`, never a bad state. §21.
- **An activity that crosses the midnight is never missed.** A sleep target
  that started at 23:00 is still running at half past midnight. §18.

---

## 3. The persistence

The migration `apps/api/migrations/0008_aivo_schedule.sql` creates two
tables.

| Table | Content |
| ----- | ------- |
| `schedule_item` | One activity: the day, the kind, the times, the duration, the priority, the status, the source, the lock, the reason and the metadata. |
| `schedule_preference` | The availability of the seven days, the preferred moment of the training, the duration, the number of sessions, the rest day, the wake-up and sleep times, the meal times and the timezone. |

The identifiers of a generated activity are deterministic: they carry the
user, the day and the kind of the activity, so the plan of a day is
reproducible and a re-planning never creates a second copy of it. The
identifiers of an activity the user creates carry the moment of the
creation.

A schedule is sensitive wellness data. It is never written to the logs and
it never leaves the API.

---

## 4. The API

The routes are mounted under `/schedule`.

| Method | Path | Answer |
| ------ | ---- | ------ |
| `GET` | `/schedule/today` | The day of the user: the activities, the summary and the conflicts. |
| `GET` | `/schedule/week` | The seven days of the week: the activities, the summaries and the conflicts. |
| `GET` | `/schedule/preferences` | The preferences the plan is built on. |
| `PUT` | `/schedule/preferences` | The stored preferences. Only the fields the client sends are changed. |
| `POST` | `/schedule/items` | An activity the user adds, with the conflicts it creates and the suggestion of the engine. |
| `PUT` | `/schedule/items/:id` | An activity the user edits. |
| `POST` | `/schedule/items/:id/move` | An activity the user moves to another day or another moment. |
| `POST` | `/schedule/items/:id/skip` | An activity the user skips, with the reason and the suggestion of the engine. |

Every route authenticates the caller and derives the user from the
server-side session. Every query of the repository is scoped by that user,
so two users never see each other's activities, and an activity of another
user is `SCHEDULE_ITEM_NOT_FOUND` rather than a forbidden answer that would
confirm that it exists.

The day is planned when it does not exist yet: the answer of
`GET /schedule/today` is always a complete day, never an empty one for a
user who never opened the app. §40.

### 4.1 The planning of a day

```text
GET /schedule/today
      │
      ▼
the days that ended are settled (the missed activities)
      │
      ▼
does the day have a plan?
      │ yes                    │ no
      ▼                        ▼
return it               read the preferences
                        read the activities the user locked
                               │
                               ▼
                    buildDayPlan (deterministic)
                               │
                               ▼
                        store the plan
```

The settlement runs before the plan is read, so a user never sees an
activity that is still marked as planned after it ended. The settlement uses
a lookback window of a few days, so a user who planned a day and never
opened the app still sees the day as it really was. §18, §37.

### 4.2 The partial replanning

The engine never regenerates a week. A skipped or a moved activity changes
that activity and nothing else:

```text
the user skips an activity
      │
      ▼
the activity becomes SKIPPED
      │
      ▼
the engine looks for the next free window that fits it
      │
      ▼
the suggestion is returned to the client
      │
      ▼
the user decides: accept, edit or keep the original
```

A locked activity is never moved: `POST /schedule/items/:id/move` answers
`SCHEDULE_LOCKED`. §19, §27, §28.

### 4.3 The configuration

| Variable | Default | Purpose |
| -------- | ------- | ------- |
| `SCHEDULE_DEFAULT_TIMEZONE` | `Asia/Ho_Chi_Minh` | The timezone used when the client sends none. |
| `SCHEDULE_HORIZON_DAYS` | `7` | The number of days the schedule looks ahead. |
| `SCHEDULE_BUFFER_MINUTES` | `5` | The gap between two activities, so the day stays breathable. |
| `SCHEDULE_SETTLEMENT_LOOKBACK_DAYS` | `14` | The number of days the settlement looks back. |
| `SCHEDULE_EXPLANATION_LOCALE` | `vi` | The language the wording is written in. |

The model that rewrites the wording is not named here: the schedule asks the
router for the `SCHEDULE` tier of the `EXPLANATION` task, and the router
resolves the cheapest model that satisfies the policy. The identifiers live in
`apps/api/src/features/ai/ai-models.config.ts`.

### 4.4 The wording of the explanations

The model rewrites the wording of the explanation of an activity and nothing
else. The API calls it once, when the day is planned, and stores its answer
in the column `explanation` of the activity.

| Layer | Responsibility |
| ----- | -------------- |
| The engine | Decides the place, the time, the duration and the code of the reason. |
| The service | Hands the calculated state to the provider and validates the answer. |
| The provider | Calls the model and parses its JSON. An unusable answer becomes `null`. |
| The client | Shows the wording of the model when it exists, the reason of the engine otherwise. |

The model never receives a weight, a measurement or a piece of health data:
it receives the state the engine calculated and the reason it decided on. A
model that is unavailable, that answers something invalid or that answers
nothing at all leaves the plan exactly as it was, and the user reads the
deterministic reason of the engine.

---

## 5. The clients

### 5.1 The web client

| File | Responsibility |
| ---- | -------------- |
| `apps/web/src/features/schedule/api.ts` | The client of the API. |
| `apps/web/src/features/schedule/view-model.ts` | The state of an activity and the keys of its copy. |
| `apps/web/src/features/schedule/schedule-today-screen.tsx` | The day. |
| `apps/web/src/features/schedule/schedule-week-screen.tsx` | The week. |
| `apps/web/app/(app)/plan/today/page.tsx` | The route of the day. |
| `apps/web/app/(app)/plan/week/page.tsx` | The route of the week. |

### 5.2 The mobile client

| File | Responsibility |
| ---- | -------------- |
| `apps/mobile/src/features/schedule/api.ts` | The client of the API. |
| `apps/mobile/src/features/schedule/view-model.ts` | The state of an activity and the keys of its copy. |
| `apps/mobile/src/features/schedule/theme.ts` | The tokens of the screens. |
| `apps/mobile/src/features/schedule/hooks/use-schedule.ts` | The loading, the empty and the error states. |
| `apps/mobile/src/features/schedule/screens/schedule-today-screen.tsx` | The day. |
| `apps/mobile/src/features/schedule/screens/schedule-week-screen.tsx` | The week. |
| `apps/mobile/src/app/(tabs)/plan/index.tsx` | The route of the Plan destination. |
| `apps/mobile/src/app/(tabs)/plan/today/index.tsx` | The route of the day. |
| `apps/mobile/src/app/(tabs)/plan/week/index.tsx` | The route of the week. |

Both clients send the timezone of their own calendar as the `tz` query
parameter, so the server buckets the days the way the user sees them. §6.

Neither client places an activity and neither calculates a number: the
times, the durations, the conflicts and the states all come from the server.
The copy of an activity lives in `@aivo/i18n`, so the web app and the mobile
app render the same day in the same way.

### 5.2a The Plan destination (2026-11-23)

The Plan destination was rebuilt on the design of the Stitch project
`htdung-aivo`. The destination answers one question — "what should I do?" —
and it answers it in two views that share the page.

The view lives in the URL (`/plan?view=workout`), so a link and the end of a
session can open the workout view directly.

| View | What it holds |
| --- | --- |
| `plan` | The goal of the day, the streak, the menu of the day, the plan of the day and the links to the week and the missions. |
| `workout` | The state of the body, the one action that starts a session, the history and the suggestions of the coach. |

The page carries the deep forest field of the Home page, so the two pages of
the app share one visual language. The palette lives in
`packages/theme/src/home-colors.ts` and the scale lives in
`apps/mobile/src/constants/forest-scale.ts`.

| Concern | Where |
| --- | --- |
| The palette of the field | `@aivo/theme`, through `useForestColors` |
| The blocks of the plan | `apps/mobile/src/features/plan/components/*` |
| The view of the workout | `apps/mobile/src/features/coach/screens/workout-picker-view.tsx` |
| The switch of the two views | `apps/mobile/src/components/page-tabs-header.tsx` |
| The copy of the new blocks | `packages/i18n/src/dictionaries/plan.ts` |

The workout view renders inside the forest field, so it reads the palette of
the page and not the palette of the coach screens. The shared `Button` accepts
a palette for the same reason: the one action of the view wears the solid
green of the brand.

The "Tập luyện" tab of the page is the picker of the exercises, the design
of the Stitch project `htdung-aivo` (`4deb61ad81a940e3a9a8a6d2a94d93cc`).
The list is read from the catalogue of `@aivo/coach-content`, the filter of
the family is read from the same catalogue, and the badge of the header
carries the readiness the engine of the server calculated. The design shows a
static `AI Sẵn sàng`; the app shows what it knows. The history of the
sessions stays one tap away under the list, so the route of the log is never
orphaned.

The navigation of the app is a floating pill that hides itself when the
screen is quiet. §4 of the note of the navigation.

### 5.2b The Plan workspace of the web app (2026-11-24)

The route `/plan` of the web app was rebuilt on the design of the Stitch
project `htdung-aivo`. The route is a workspace of the day instead of a list
of links: the four metrics of the day, the conflict the engine found, the
stream of the activities of the day and the week ahead.

The workspace reads the day, the week, the preferences, the diary of the day
and the missions in five separate reads. A failed read leaves the rest of the
screen alive: the day is the plan, the week is a summary of it.

| Concern | Where |
| --- | --- |
| The workspace | `apps/web/src/features/plan/plan-screen.tsx` |
| The blocks of the workspace | `apps/web/src/features/plan/plan-*.tsx` |
| The route | `apps/web/app/(app)/plan/page.tsx` |
| The copy of the workspace | `packages/i18n/src/dictionaries/web-plan.ts` |

The workspace sits on the forest field of the brand, the same field the
dashboard of the web app uses, so the two pages of the signed-in area read as
one product.

The metrics of the day come from the engine: the activities that are done,
the energy of the day, the minutes of training and the streak of the user.
A metric the server did not send stays missing instead of being shown as a
zero.

The conflict banner never moves an activity: it sends the user to the day,
where the conflict is resolved with the actions of the day.

### 5.3 The navigation
`/plan/today` and `/plan/week` left the placeholder list of
`packages/navigation/src/routes.ts`: the routes exist and they are built.

---

## 6. The localization

The server sends the kind of an activity, its status, the code of the reason
of its place and the numbers it is based on. The dictionary turns them into
a sentence in the language of the visitor, so the copy of the schedule
exists in exactly one place.

The copy explains without accusing: a missed activity is an activity that was
missed, never a failure. §16, §18.

The helpers of `packages/i18n/src/dictionaries/schedule.ts` map every value
the API can return onto its key, so a key that does not exist is a compile
error rather than a sentence that renders the key itself.

---

## 7. The tests

| Suite | Location |
| ----- | -------- |
| Engine | `packages/analytics/src/schedule.test.ts` |
| API | `apps/api/src/features/schedule/schedule.routes.test.ts` |
| Web | `apps/web/src/features/schedule/schedule-screen.test.tsx` |
| Web | `apps/web/src/features/plan/plan-screen.test.tsx`, `apps/web/app/(app)/plan/page.test.tsx` |
| Mobile | `apps/mobile/src/features/schedule/api.test.ts`, `apps/mobile/src/features/schedule/view-model.test.ts` |
| Mobile | `apps/mobile/src/features/plan/plan-destination.test.ts`, `apps/mobile/src/features/plan/goal-of-day.test.ts`, `apps/mobile/src/features/navigation/plan-sections.test.ts`, `apps/mobile/src/features/navigation/floating-tab-bar.test.ts` |
| OpenAPI | `apps/api/src/openapi/document.test.ts` |

The API suite covers the authentication, the invalid timezone, the plan of
the day, the week, the preferences, the isolation between two users, the
move of an activity and the lock.

---

## 8. The deviations from the specification

Every deviation below is deliberate. The specification is the contract of
the product, so a deviation has to be visible.

### 8.1 The AI only rewrites the wording

The specification asks the model to generate the plan. The implementation
keeps the placement in the deterministic engine and lets the model rewrite
the explanation of an activity. The reason is §33 and §34: a plan whose
numbers come from a model is not reproducible and not auditable, and a
schedule that moves a session to an impossible hour is worse than a schedule
that never moves. The interface of the provider
(`apps/api/src/features/schedule/schedule.ai.provider.ts`) is ready for the
full planner: it receives the calculated state and it is validated before
it is used. The wording it produces is stored next to the deterministic
reason, so a client always has an explanation, even without a model.

**One request per day, for today only (2026-11-18).** The wording used to
cost one model call per activity, sequentially, inside the request: the
first open of the week made up to 7 days × every activity of a day, and the
Plan screen waited for all of them. Now:

- Planning a day never calls a model. The plan is stored without a note.
- `GET /schedule/today` asks `explainDay` once for the whole day, with the
  context of the day (recovery, sessions of the week, preferred moment) and
  at most 3 activities: the workouts and the recovery sessions the engine
  placed (§16 "Prefer explanations for workout changes, recovery changes").
  A meal, a reminder or an activity of the user keeps the reason of the
  engine.
- The activities travel as numbered tuples, never with their identifiers.
- `GET /schedule/week` never calls a model.
- A day is asked once: the activities carry `metadata.aiNoteAttemptedAt`
  after the attempt, whether the model answered or not, so a failing model
  is not called again on every refresh.
- One `AI_SCHEDULE` unit covers the day, and it is released when the model
  writes nothing.
- On the Worker the notes are written in `executionCtx.waitUntil`, after the
  response, so the plan never waits for a model; the next read shows them.
  Without an execution context (the tests) they are written before the
  response.

**Only the Schedule screen starts the notes (2026-11-18).** `GET
/schedule/today` writes the notes only with `explain=true`, which the Schedule
screen of the Web (`schedule-today-screen.tsx`) and of the Mobile app
(`useScheduleToday({ explain: true })`) send. Home ("Kế hoạch hôm nay") and the
week read the same day without it and never call a model. With the marker
above, the model runs at most once a day per user, and only when the user
opens the Schedule screen.

### 8.1a The sessions, their calories and the body signals (2026-11-18)

- A workout carries `metadata.session` (`SessionPlan` of
  `packages/analytics/src/workout-plan.ts`): a 5 minute warm-up when the
  session lasts 20 minutes or more, then the exercises of the catalog with
  their sets, reps or hold and minutes, filling the duration exactly. The
  focus rotates over the training days of the week (lower body, upper body,
  full body); a low recovery keeps the light exercises, 2 sets, 75 % of the
  reps.
- Every workout, recovery session and walk carries
  `metadata.caloriesBurned` = MET × latest weight × hours (`null` without a
  weight). `summary.caloriesBurned` of a day and of a week adds the
  activities planned, under way or done; a skipped one burned nothing.
- `POST /schedule/items/:id/skip` with `TIRED` or `SORE` on a workout adds a
  15 minute stretching session at the same moment (`metadata.replaces`), and
  the next day is planned with a `LOW` recovery. `SORE` also stores the
  muscle groups of the session (`metadata.soreFamilies`), which the next
  day's session avoids. `BUSY` keeps the suggestion of the next free slot.
- `POST /schedule/items/:id/swap-exercise` `{ exerciseId }` replaces one
  exercise: never harder, not already in the session, the same muscles when
  the catalog has one (it has two lower body exercises only, so a lower body
  session may fall back to another light exercise). The calories are
  recalculated. A missing exercise answers `400`, no replacement
  `409 SCHEDULE_NO_ALTERNATIVE`.

None of these calls a model.

### 8.1b The meals of the day (2026-11-18)

- `packages/analytics/src/meal-suggestion.ts`: what is left to eat = target −
  eaten (never below zero); the target of a slot = what is left × the share of
  the slot (breakfast 25 %, lunch 35 %, dinner 40 %) over the slots still to
  come; the dish of a slot = the option closest to its target, calories first
  and protein at half weight, never twice a day. The calories the activities
  burn are shown next to the balance but not added to it: the target already
  counts the activity level.
- When a day is planned, every meal slot still to come (today: after now; a
  day to come: every slot; a past day: none) gets `metadata.suggestion`, a
  `shortlist` of 3 dishes, its target and `seenMealIds`. The options are the
  curated library filtered by the allergens and the diet of the onboarding,
  then the dishes stored in `nutrition_ai_meal` for the slot. Without a plan
  target no dish is suggested.
- `GET /schedule/today` carries `energy` (`ScheduleEnergyBalance`): target,
  eaten (the meals of the local day, read in a bounded window), burned and
  left.
- The one AI request of the day (Schedule screen only) also lets the model
  pick one dish per slot among the shortlist of the engine. A pick outside the
  shortlist is dropped; the slot is never asked again.
- `POST /schedule/items/:id/swap-meal`: the next dish closest to the target
  the user has not seen, from the library, then from `nutrition_ai_meal`. Only
  when both ran out does a model write one dish
  (`schedule-meal.ai.provider.ts`, `NUTRITION.MEAL_RECOMMENDATION`), metered as
  `MEAL_REPLACEMENT`. The dish is kept only when it is plausible (100–1,500
  kcal, energy within 25 % of its macronutrients), stored once for every user
  (`migrations/0014_aivo_ai_meal.sql`, unique per slot and name) and shown as
  "Ước tính bởi AI". Nothing left answers `409 SCHEDULE_NO_ALTERNATIVE`.
- The Schedule screens of the Web and the Mobile app show the dish with its
  calories and protein, a "Đổi món" button and the energy line.

### 8.2 The schedule of the day is the entry point, the week is planned with it

The specification asks the week to be the source of the plan of the day. The
implementation plans the day of the request with the same engine and the
same distribution, so the two answers never disagree. A plan of a week is
stored the same way a plan of a day is stored.

### 8.3 The context of the planning is reduced

The specification builds the planning context from the profile, the goals,
the availability, the preferences, the workout history, the nutrition
history, the sleep data, the recovery status, the missions, the previous
schedule and the recent behavior.

The implementation reads the availability, the preferences, the load of the
recent sessions of the coach feature and the activities the user locked. The
profile, the goals, the sleep, the nutrition and the missions are not read
yet: the engine has the hooks for them, and they fill in as soon as the
owning features expose them. §8, §9.1.

### 8.4 The recovery is a state, not a measurement

The specification reads the sleep, the soreness and the fatigue of the user.
The implementation reads the load of the recent sessions of the coach
feature and derives three states: `GOOD`, `MODERATE` and `LOW`. A missing
measurement is a neutral state, never a bad one. §21.

### 8.5 The notifications are Phase 2

AIVO has no push infrastructure yet, so the schedule is not announced. The
specification lists the notifications in the MVP; they need the channel
first. §31.

### 8.6 The natural language scheduling is Phase 2

The AI Coach can move a session once the AI Coach owns the schedule
operations. The operations of the API exist and are ready for it. §26.

### 8.7 The calendar integration is Phase 2

The specification places the calendar integration in Phase 2 as well. The
conflict detection works on the activities of AIVO, so an external event
becomes a conflict as soon as it is imported. §30.

### 8.8 The behavior tracking is partial

The status of an activity, the moment of the creation and the moment of the
last update are stored, so the completion, the skip, the miss and the
reschedule are all observable. The planned time, the actual start time and
the count of the reschedules are not stored yet. §37.

### 8.9 The totals of a week come from the engine (2026-11-17)

`GET /schedule/week` carries `summary` (`ScheduleWeekSummary`): the
workouts, the recovery activities, the total, the completed, the missed and
the remaining activities and the minutes of training, counted by
`summarizeScheduleWeek` of `packages/analytics`. Every day summary also
carries `remainingItems`: the activities still planned or under way. A
skipped, a missed or a cancelled activity is never "left to do".

The Web and the Mobile week screens used to count these totals with `reduce`,
and the day screens computed "left" as `total - completed`, so a skipped
activity still read as left. The clients now show the values of the server.
The Web week summary also showed the completed count under the label of the
workouts; it now has its own label ("Đã hoàn thành"). The contract only gains
fields, but the clients read them, so the API must be deployed first.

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

## Main meal slots (2026-11 review fix)

Breakfast, lunch and dinner are main meals. `planDayMeals` and
`nextMealOption` never pick a `drinkOnly` option and only pick a dish that
brings at least half of the calories and a quarter of the protein of the slot
target (`MEAL_SLOT_MINIMUM_SHARE`). When nothing qualifies the slot gets no
dish and a swap may ask the model for one. The planner marks a curated dish as
`drinkOnly` when every ingredient is in the `DRINK` category.

## Fix: the schedule never loaded (2026-11-19)

- A database that applied the first version of `0008` has no `schedule_item.explanation`, so every read failed with `no such column: explanation`. Migration `0017_aivo_schedule_explanation.sql` rebuilds the table and works with or without the column. The model explanation is not copied; the next generation writes it again.
- `saveItems` bound 20 values to a 21-placeholder statement (`?21`), so no day was ever stored. The statement now uses 20 placeholders.
- Both are covered by `src/db/repositories/schedule.repository.test.ts`, which runs the real migrations on SQLite.

## The day became the default of the Plan (2026-11-24)

The Plan used to be a directory of links. It now shows the day itself first,
so the user opens the Plan and sees what the day holds, without a click.

### The shared content of the schedule

The two clients used to keep their own copy of the view model of a row, and
the two copies drifted. The logic moved to `packages/schedule-content`, so
the Web app and the Mobile app render the same day with the same words.

| Module | Responsibility |
| --- | --- |
| `packages/schedule-content/src/view-model.ts` | The title, the status, the reason, the session and the actions of an activity. |
| `packages/schedule-content/src/skip.ts` | The reasons of a skip, the preview of the consequence and the snapshot of the undo. |
| `packages/schedule-content/src/deep-link.ts` | The anchor of an activity and the links that open it. |

### The row of an activity

The row carried three layers of information: the kind of the activity, the
status and the explanation of the model. It now carries three things and no
more: the title, the status as a chip, and the actions. The reason why the
activity sits where it sits sits behind a "Tại sao?" button, so the day
reads at a glance and the user can still ask why.

| Platform | The row | The disclosure |
| --- | --- | --- |
| Web | `apps/web/src/features/schedule/schedule-today-screen.tsx` | `<details>` |
| Mobile | `apps/mobile/src/features/schedule/screens/schedule-today-screen.tsx` | a `Pressable` that opens the reason |

### The confirmation of a skip

A skip with the reason "I am tired" or "I am sore" replaces the workout with
a recovery session. The client now says so before the change happens, and
the skip only runs when the user confirms it.

| Platform | The sheet | The copy |
| --- | --- | --- |
| Web | `apps/web/src/features/schedule/components/skip-confirm-sheet.tsx` | `schedule.skip.confirmWarning` |
| Mobile | `apps/mobile/src/features/schedule/components/skip-confirm-sheet.tsx` | the same key |

The reason is chosen first and confirmed second, so the sheet always knows
which reason it explains.

### The undo of a skip

The skip takes a snapshot of the activity before it changes it, and the client
offers the undo for ten seconds (`SCHEDULE_UNDO_WINDOW_MS`). The undo puts
the activity back to the status it had and reads the day again, because a
recovery session may have been added to it.

| Platform | The notice |
| --- | --- |
| Web | `apps/web/src/features/schedule/components/undo-notice.tsx` |
| Mobile | `apps/mobile/src/features/schedule/components/undo-notice.tsx` |

### The micro-feedback of a completion

A completed activity acknowledges the tap in place: the tick of the row
settles and the title is struck through. The Web uses the CSS of
`aivo-check-mark` and `aivo-settle`, and the Mobile uses Reanimated with
the reduced-motion setting of the system.

### The deep link of an activity

A notification says "your workout starts in 20 minutes". The link it carries
opens the activity itself, not the day.

| Platform | The shape of the link | The reader |
| --- | --- | --- |
| Web | `/plan/today#item-<id>` | `scheduleItemIdOfHref` |
| Mobile | `/plan/today?item=<id>` | `scheduleItemIdOfQuery` |

A native router has no anchor, so the Mobile client carries the identifier in
a query parameter. Both clients read the same identifier, so one
notification opens the same activity on both platforms.
