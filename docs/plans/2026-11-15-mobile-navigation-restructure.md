# Mobile Navigation Restructure & Layout Fit — Implementation Plan

> Date: 2026-11-15
> Branch: `feat/ui-ux-gap-fixes` → merged into `main`
> Scope: `apps/mobile` (primary), `packages/navigation`, `packages/types`, `apps/web` (shared contract)

## 1. The Requirement

Six changes were asked for:

1. Move the meal plan to a new tab.
2. Move "ask with AI coach" to a new tab.
3. Every screen must fit the size of the screen.
4. Move the streak section of the home screen to the Plan tab.
5. Remove the loading overlay of the logo in the app.
6. Move all the code to `main`, push to `origin`, and fix every conflict.

The shape of the navigation was decided with the user:

```text
Home │ Plan │ Coach │ Meal Plan │ Progress │ Profile
```

Six bottom tabs. The Coach tab lands on the AI chat, and the workout
session moves under the Plan tab.

## 2. The Plan

### 2.1 The shared navigation contract

The five destinations are a shared contract: `packages/types` declares the
union, `packages/navigation` holds the metadata, and the Web client renders
it. A sixth destination changes all three.

| File | Change |
| --- | --- |
| `packages/types/src/navigation.ts` | `PrimaryDestination` gains `"meals"` |
| `packages/navigation/src/destinations.ts` | `PRIMARY_DESTINATIONS` gains `meals`; `DESTINATION_METADATA.meals` |
| `packages/navigation/src/destinations.ts` | `resolveDestination` maps `/meals` |
| `apps/web/src/features/navigation/primary-navigation.tsx` | the Lucide icon of the destination |
| `apps/web/src/app/**` | the route of the destination |

The order of the tabs follows the day of a user, so the meal plan sits
between the coach and the progress:

```text
Home  →  Plan  →  Coach  →  Meals  →  Progress  →  Profile
```

### 2.2 The Mobile routes

```text
app/(tabs)/meals/                      NEW  the tab of the meal plan
  _layout.tsx
  index.tsx                            the meal plan of the day
app/(tabs)/coach/
  index.tsx                            now lands on the AI chat
  chat/index.tsx                       NEW  the chat, one tap away
  exercise.tsx                         moved under /plan/workout
  session.tsx                          moved under /plan/workout
  summary.tsx                          moved under /plan/workout
app/(tabs)/plan/
  workout/exercise.tsx                 moved
  workout/session.tsx                  moved
  workout/summary.tsx                  moved
```

The workout session moves under Plan because the Plan tab answers "what
should I do?", and a workout of the day is exactly that. The Coach tab
answers "why?", which is the question of the chat.

### 2.3 The streak moves to the Plan tab

The streak lives in `MissionsWidget`, which the dashboard renders. The
widget splits into two parts:

- the streak card, which the Plan tab renders;
- the missions card, which stays on the dashboard.

The Plan tab opens with the streak, because the plan of the day is decided
by how the streak stands.

### 2.4 The logo loading overlay is removed

`AnimatedSplashOverlay` paints the mark over the whole app while the theme
and the typeface load. It is removed, and the native splash screen hides as
soon as the theme is known.

### 2.5 Every screen fits the screen

The screens that could overflow on a small phone are fixed:

| Risk | Fix |
| --- | --- |
| the row of the day of a meal plan holds a title and a meta on one line | the meta wraps under the title below 380 px |
| the row of a macro holds a label and a number | the row shrinks, the number never wraps |
| the chips of a plan wrap already | kept |
| the row of the metrics of the dashboard | the value never shrinks below the size of the type scale |
| the row of the actions of the home | the actions stack below 360 px |

The rule is a single one: a row of two elements never overflows, because
the second element wraps and the first one keeps its size.

## 3. The Order Of The Work

```text
1. The shared contract of the sixth destination
2. The routes of the Mobile app
3. The streak moves to the Plan tab
4. The logo overlay is removed
5. The screens fit the screen
6. The specs and the implementation notes
7. The verification
8. The merge into main and the push
```

## 4. The Verification

```bash
pnpm check-types
pnpm lint
pnpm test
```

Then the app is verified on the physical iPhone: every tab opens, the
back affordance works, and no screen overflows at the width of a small
phone.

## 5. The Risks

| Risk | Mitigation |
| --- | --- |
| a sixth tab is cramped on a small phone | the labels are short, and the icons are vectors |
| the Web client breaks on a new destination | the Web renders the shared list, so the new destination needs an icon and a route |
| a deep link to a moved route breaks | the old paths stay as redirects in the layout of the tab |
