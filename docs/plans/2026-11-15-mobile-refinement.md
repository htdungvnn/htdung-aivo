# Mobile refinement — 6 destinations

**Branch:** `main`
**Date:** 2026-11-15

## Goal

Refine the five screens the user named, on top of the existing implementation.
Nothing new is invented: every number and every recommendation already comes
from the API, and this plan only changes where the client shows it and which
control the user gets.

| # | Destination | Change |
| - | ----------- | ------ |
| 1 | Home | Drop the logo and the greeting, keep the health charts. Add a body metric switch (weight / BMI). |
| 2 | Plan | Add "today's goal" and "today's plan" (meal + exercise) on top of the streak. |
| 3 | Coach (AI support) | Add ready-made sample messages the user can send. |
| 4 | Coach tab / workout | Give every exercise a camera setup guide and an action form guide. |
| 5 | Meals | AI recommended menu on the tab, plus budget + time inputs that recommend dishes and a menu that matches the goal. |
| 6 | Profile | Untouched. |

## Decisions

- The plan of the day is **built by the Plan tab**: it reads the schedule
  (`GET /schedule/today`, which already plans the day and already carries the
  MEAL and WORKOUT items) and the meal plan (`GET /nutrition/meal-plans`).
  Both answers exist today, so no new endpoint is written.
- The chat stays a **client-side screen**. Sending a question keeps routing to
  the conversation placeholder; no coach conversation endpoint is written this
  round.
- The body metric switch is a **query parameter**, not a client-side toggle of
  the series. The client only asks for the metric it wants to read, and the
  server decides what the data supports.
- The **meal plan screen is kept**. The AI menu answers "what should I eat?",
  the plan answers "what did I plan?". The Meals tab shows the AI menu and
  keeps the plan one tap below, so no existing feature is lost.

## Changes

### 1. Home — `apps/mobile/src/app/(tabs)/home/index.tsx`

- Remove `AnimatedIcon`, the display name and the email block. The dead
  components (`animated-icon.tsx`, `animated-icon.web.tsx` and their stylesheet)
  are deleted.
- Keep the dashboard, which already carries the charts of the activity, of the
  workouts, of the nutrition and of the weight.
- Add the **body metric switch** to the dashboard: the API already returns
  `body.availableMetrics` (`weight`, `bmi`), so the client picks one and the
  chart follows. The switch is a query parameter, so the choice is shared by
  the API and the client.
- The card of the body shows the weight and the body mass index at the same
  time, so the screen never has to ask the server twice.

### 2. Plan — `apps/mobile/src/app/(tabs)/plan/index.tsx`

New blocks, in this order:

1. **Goal of the day** — the daily goal of the missions, with the progress.
   The missions already own the goal (`GET /missions`), so the plan shows it.
2. **Plan of the day** — the schedule of the day. The API plans it and marks
   the source of every item `AI`, `USER` or `SYSTEM`, so the plan of the day
   shows the exercise and the meal with the reason why they sit where they sit.
3. **Meal plan of the day** — the meals the server planned (`GET /nutrition/meal-plans`).
4. **Streak** — the `StreakCard` that is already there.

### 3. Coach chat — `apps/mobile/src/features/coach/screens/coach-chat-screen.tsx`

- Add the **sample messages**: a set of ready-made questions, grouped, that
  the user presses to send. The list lives in a module as data, so a test can
  read it without rendering.

### 4. Exercise guides — `apps/mobile/src/features/coach/screens/exercise-picker-screen.tsx`

- Every exercise card shows the **camera setup** (the camera that should look
  at the exercise, taken from `cameraFacingOfExercise` of `@aivo/coach-content`).
- A new screen `exercise-guide-screen.tsx` opens per exercise and shows:
  - the camera setup, in the words of the dictionary;
  - the **action form**: the start position, the bottom position and the
    mistakes to avoid, derived from the `formRules` of the exercise profile.

The guide lives in `@aivo/coach-content` as data, and the sentences live in
`@aivo/i18n`. The mobile view model joins the two, so a screen never builds a
key of the dictionary on its own.

### 5. Meals — `apps/mobile/src/app/(tabs)/meals/index.tsx`

- The tab opens on the **AI recommended menu** for the day.
- The user gives a **budget** and a **preparation time**, and the screen asks
  the server for the dishes that match (`POST /nutrition/recommendations`
  already takes `budgetAmount` and `maxTimeMinutes`) and for the **menu** that
  matches the goal (`POST /nutrition/meal-plans` already takes the budget and
  the preparation time).
- The constraints are offered as presets (30k / 50k / 80k ₫ and 15 / 30 / 45
  minutes) and as a field the user types into, so any budget and any time work.
- The existing `NutritionMealPlanScreen` stays, one tap below the tab.

### 6. Profile — untouched.

## Packages

| Package | Change |
| ------- | ------ |
| `@aivo/types` | The body metric of the dashboard request. |
| `@aivo/validation` | The body metric of the dashboard query. |
| `@aivo/analytics` | The BMI series, next to the weight series. |
| `@aivo/i18n` | The copy of the new blocks, in `vi` and `en`. |
| `@aivo/coach-content` | The action form of an exercise, as data. |

## Files

**New**

```text
apps/mobile/src/app/(tabs)/plan/workout/exercise/guide.tsx
apps/mobile/src/features/dashboard/components/body-metric-switch.tsx
apps/mobile/src/features/dashboard/home-screen.test.ts
apps/mobile/src/features/plan/components/goal-of-day.tsx
apps/mobile/src/features/plan/components/plan-of-day.tsx
apps/mobile/src/features/plan/components/meal-plan-of-day.tsx
apps/mobile/src/features/plan/plan-destination.test.ts
apps/mobile/src/features/coach/components/exercise-guide-card.tsx
apps/mobile/src/features/coach/screens/exercise-guide-screen.tsx
apps/mobile/src/features/coach/guide-view-model.ts
apps/mobile/src/features/coach/chat-samples.ts
apps/mobile/src/features/coach/coach-guide.test.ts
apps/mobile/src/features/nutrition/components/meal-recommendation-panel.tsx
apps/mobile/src/features/nutrition/ai-menu.test.ts
packages/coach-content/src/guide.ts
packages/coach-content/src/guide.test.ts
packages/i18n/src/dictionaries/plan.ts
```

**Changed**

```text
apps/mobile/src/app/(tabs)/home/index.tsx
apps/mobile/src/app/(tabs)/plan/index.tsx
apps/mobile/src/app/(tabs)/plan/_layout.tsx
apps/mobile/src/app/(tabs)/meals/index.tsx
apps/mobile/src/features/dashboard/screens/dashboard-screen.tsx
apps/mobile/src/features/dashboard/hooks/use-dashboard.ts
apps/mobile/src/features/dashboard/api.ts
apps/mobile/src/features/coach/screens/exercise-picker-screen.tsx
apps/mobile/src/features/coach/screens/coach-chat-screen.tsx
apps/mobile/src/features/nutrition/api.ts
packages/i18n/src/dictionaries/{dashboard,nutrition,coach,index}.ts
packages/analytics/src/body.ts
packages/analytics/src/dashboard.ts
packages/types/src/dashboard.ts
packages/validation/src/dashboard.ts
packages/coach-content/src/index.ts
apps/api/src/features/dashboard/dashboard.service.ts
```

**Deleted**

```text
apps/mobile/src/components/animated-icon.tsx
apps/mobile/src/components/animated-icon.web.tsx
apps/mobile/src/components/animated-icon.module.css
```

## Verification

```bash
pnpm check-types
pnpm lint
pnpm test
```

The mobile test suite covers the brand font, so every new text goes through
`AivoText`.
