# Rebuild seven screens of the Mobile app on the Stitch design

**Date:** 2026-11-26
**Branch:** `feature/web-nutrition-stitch` → new branch `feature/mobile-stitch-screens`
**Stitch project:** `15267765262943648802` (htdung-aivo)

## 1. The goal

The Stitch project carries seven **mobile** designs (780 × 2158 to 780 × 3368).
They are the dark forest direction of the brand: a deep field, a mint accent
and a soft emerald glow. This branch rebuilds the seven screens of the Mobile
app on those designs and adapts the API so the screens have the data the
designs show.

| # | Screen | Stitch id | Route of the app |
| --- | --- | --- | --- |
| 1 | Kế hoạch — Hôm nay | `6515d3ec37434b2a954c3993dbb02676` | `/plan/today` |
| 2 | Kế hoạch — Tuần này | `b546e6f34b754c0c812ca9b9a331528a` | `/plan/week` |
| 3 | Trang chủ — Nhiệm vụ & Chuỗi ngày | `d7ca849f8ef446baae8ac4c0c444435d` | `/home` (tab `today`) |
| 4 | Buổi tập — Chọn bài tập | `4deb61ad81a940e3a9a8a6d2a94d93cc` | `/plan/workout/exercise` |
| 5 | Chuỗi ngày & Lịch sử duy trì | `14cf943a6ec849978a822f62096df4c3` | `/home/streak` |
| 6 | Quét món ăn AI | `529df80aef8b4f5a97fcc546149de9a8` | `/plan/nutrition/scan` |
| 7 | Hướng dẫn tập & Đặt camera | `050b372255bd473893cd5973bdd271ee` | `/plan/workout/exercise/guide` |

## 2. The rule of the branch

The design is a mockup. **The rules of the product win over the mockup.**

Every number on a screen comes from the server, through `packages/analytics`
for the formulas. A client never computes a metric, never decides that a day
is a streak and never invents a source AIVO does not have.

| The design shows | What the app shows | Why |
| --- | --- | --- |
| The iOS status bar, the dynamic island and the home indicator | Nothing | The OS draws them. Drawing them twice is a bug. |
| The floating bottom navigation | The tab bar of the app | The navigation is shared and lives in `packages/navigation`. |
| The header of the coach (`Trò chuyện` / `Phân tích`) | The header of the app | Only the coach carries that switch. |
| `AI Sẵn sàng` | Nothing | AIVO has no state of readiness to show. |
| `Góc quay: Hông (90°)` | The camera the exercise needs | The camera is read from the profile of the exercise, never guessed. |
| `Khung người đầy đủ` on the diagram | Nothing | The diagram is a drawing, not a measurement. |
| The four corners of the viewfinder of the scan | The dashed frame of the photo | The reticles are decoration; the frame is the shot. |
| `Plus & Pro` on the card of the scan | The plan of the user, when the server knows it | The plan lives in the subscription of the user. |
| `4 xung đột trong ngày` on the week | The conflicts the week really carries | The count comes from the engine. |
| `0 / 10 hoạt động đã xong` | The activities of the day and the share that are done | The engine counts them. |
| `70 XP` and `0/4` | The XP and the missions the server sends | The XP is a server value. |
| `Xung đột lịch` + `AI điều chỉnh giờ` | The conflict and the suggestion of the engine | The suggestion is deterministic; no model is asked. |

## 3. The API adaptations

The screens of the design need data the API does not answer yet. Four
adaptations, each of them in the layer that owns the number.

### 3.1 The schedule of the day: the summary of the day

The design opens the day with a progress bar (`0 / 10 hoạt động đã xong`,
`0%`), the energy of the day and the calories the day burns.

`ScheduleDaySummary` already carries `totalItems`, `completedItems` and
`caloriesBurned`. The share is a formula, so it belongs to
`packages/analytics`:

- `packages/analytics/src/schedule-summary.ts` gains `scheduleDayProgress`,
  which turns a summary into `{ completed, total, percent }`. The engine is
  pure and reads no clock.

### 3.2 The schedule of the week: the conflicts of the week

The design shows a banner with the number of conflicts of the week and a
button that resolves them.

`GET /schedule/week` already answers with `conflicts`. What is missing is the
**resolution**: a deterministic move of the conflicting activities into the
next free window. The engine already has `findAvailableSlot`, so the
resolution is a deterministic function, never a model call:

- `packages/analytics/src/schedule.ts` gains `resolveConflicts`, which takes
  the items of a day and the windows of the availability and returns the
  moves that clear every conflict.
- `apps/api` gains `POST /schedule/conflicts/resolve`, which applies those
  moves and answers with the day that was fixed.

### 3.3 The missions of the home: the ring of the day

The design shows a ring with `0/4` and `Đã tích lũy 0 / 70 XP`.

`GET /missions/today` already answers with `progress.completedMissionCount`,
`progress.totalMissionCount`, `progress.earnedXp` and `progress.requiredXp`.
Nothing is missing, so no adaptation is needed: the client renders the
numbers the server sends.

### 3.4 The scan of the food: the retention of the photo

The design shows a card that explains that a paid plan keeps the photo for 30
days and the free plan deletes it right away.

The bucket already deletes the object after 30 days
(`apps/api/wrangler.jsonc`). What the client needs is the **retention of the
plan of the user**, so it can tell the truth:

- `packages/types/src/nutrition.ts` gains the retention of the photo of a
  scan: `photoRetentionDays: number | null` and `photoKept: boolean`.
- `apps/api` reads the plan of the user from the entitlements of the
  subscription and answers with the retention. The free plan keeps nothing,
  so the value is `0`.

The sentence about the plan lives in the dictionary of AIVO, never in the
client.

### 3.5 The scan of the food: the policy of the plan, before the photo

The card of the retention sits **under** the camera of the capture step, so
the client has to know what the plan does with the photo **before** the photo
is taken. The response of a scan only arrives after the analysis, which is
too late.

A second endpoint answers the question on its own:

- `packages/types/src/nutrition.ts` gains `FoodScanPolicy`: the plan of the
  user, `photoKept`, `photoRetentionDays` and `scanEnabled`.
- `apps/api` gains `GET /nutrition/scans/policy`, which reads the plan and the
  entitlements of the user and answers with the policy of the scan.
- `apps/api/src/features/billing/billing.guard.ts` gains `planOf`, so the
  route reads the plan of the user through the guard instead of guessing it.

The client never guesses a duration. A failed read leaves the card silent,
because the screen must never promise a photo the Free plan drops right away.

## 4. The design system of the screens

The designs use a vocabulary the app already owns:

| The design | The app |
| --- | --- |
| `bg-forest-900` | `colors.canvas` of `HomePalette` |
| `bg-surface-container` | `colors.surface` |
| `bg-surface-container-low` | `colors.surfaceLow` |
| `bg-surface-container-high` | `colors.surfaceHigh` |
| `bg-surface-container-lowest` | `colors.surfaceLowest` |
| `border-forest-700` | `colors.line` |
| `text-emerald-400` | `colors.brand` |
| `bg-emerald-500` | `colors.brandSurface` |
| `text-red-400` | `colors.danger` |

The forest palette lives in `packages/theme/src/home-colors.ts` and is shared
with the Web app, so the seven screens read the same values as the Home page.

The radii and the spacing of the screens follow the scale of the feature that
owns the screen, so the screens keep the rhythm of the app.

## 5. The seven screens

### 5.1 Hôm nay (`/plan/today`)

`apps/mobile/src/features/schedule/screens/schedule-today-screen.tsx`

- the header keeps the eyebrow, the title and the description;
- a progress bar shows the share of the activities that are done;
- the energy of the day keeps its sentence and the calories of the day get
  their own line with the flame;
- the conflict keeps its banner and gains the suggestion of the engine, with
  the button that applies it;
- the day becomes a **timeline**: a stem, a node per activity, the moment on
  the left and the body on the right;
- the meal of a moment carries the dish the engine suggested, with its
  calories and its protein, and the `Đổi món` action;
- the actions are the pair of the design: the solid `Hoàn thành` and the
  outlined `Bỏ qua`.

### 5.2 This week (`/plan/week`)

`apps/mobile/src/features/schedule/screens/schedule-week-screen.tsx`

- the header carries the range of the week;
- the card of the overview holds the three counters of the design and the
  progress bar;
- the banner of the conflicts carries the count and the button that resolves
  them;
- every day is a card with its timeline of moments.

### 5.3 The home (`/home`)

`apps/mobile/src/features/dashboard/home/components/`

The Home page keeps its two views. The `today` view gains the block of the
missions of the design:

- the banner of the day with the ring of the progress, the XP and the count
  of the missions;
- the missions as cards with their XP and their action;
- the card of the streak with the flame and the count of the days.

`apps/mobile/src/features/missions/components/missions-widget.tsx` is
rewritten on the design and the streak card of the design replaces the plain
streak row of the Home.

### 5.4 Pick an exercise (`/plan/workout/exercise`)

`apps/mobile/src/features/coach/screens/exercise-picker-screen.tsx`

- the header keeps the question and gains the readiness of the coach, which
  the design draws as a chip;
- the filter chips of the design filter the catalogue by family: `Tất cả`,
  `Thân dưới`, `Thân trên`, `Core`. The family is read from the catalogue of
  `@aivo/coach-content`, so the filter never contradicts the exercises;
- every exercise is a card with its icon, the camera it needs and the button
  of the guide.

### 5.5 The streak (`/home/streak`)

`apps/mobile/src/features/missions/screens/streak-screen.tsx`

- the hero card of the streak carries the state of the day, the number of the
  days, the flame and the two counters of the record and of the total;
- the calendar becomes a **month**: a header with the month and the two
  buttons, the row of the days of the week and the grid of the days, with the
  legend;
- the month is chosen by the user and the calendar is read again for it.

### 5.6 Scan a dish (`/plan/nutrition/scan`)

`apps/mobile/src/features/nutrition/screens/nutrition-scan-screen.tsx`

- the capture step becomes the viewfinder of the design: the dashed frame, the
  four corners of the reticle, the camera capsule, the `AI` badge and the
  hint;
- the two buttons of the camera and of the library sit side by side;
- the primary action is the gradient `Phân tích bữa ăn`;
- the card of the retention of the photo explains what the plan of the user
  does with the photo. The duration comes from `GET /nutrition/scans/policy`,
  so the card never promises 30 days on a plan that drops the photo.

### 5.7 The guide of the exercise (`/plan/workout/exercise/guide`)

`apps/mobile/src/features/coach/screens/exercise-guide-screen.tsx`

- the header carries the name of the exercise and the camera it needs, read
  from the profile of the exercise;
- the segmented control switches between `Góc quay camera` and
  `Kỹ thuật động tác`;
- the camera section keeps the four steps of the setup and shows the angle
  the exercise is calibrated with;
- the technique section keeps the start and the bottom position;
- the mistakes keep their own color, the way the design draws them;
- the button at the bottom starts the session.

## 6. The files

### The API

| File | What |
| --- | --- |
| `packages/analytics/src/schedule-summary.ts` | The share of the activities that are done |
| `packages/analytics/src/schedule-summary.test.ts` | Its tests |
| `packages/analytics/src/index.ts` | The exports of the engine |
| `packages/analytics/src/schedule.ts` | `resolveConflicts` |
| `packages/analytics/src/schedule.test.ts` | Its tests |
| `packages/types/src/schedule.ts` | The request of the resolution |
| `packages/types/src/nutrition.ts` | The retention of the photo and the policy of the scan |
| `packages/validation/src/schedule.ts` | The schema of the request |
| `packages/validation/src/nutrition.ts` | The schema of the response |
| `packages/validation/src/responses.ts` | The response schemas |
| `apps/api/src/features/billing/billing.guard.ts` | The plan of the user, read through the guard |
| `apps/api/src/features/schedule/schedule.service.ts` | The resolution of the conflicts |
| `apps/api/src/features/schedule/schedule.schemas.ts` | The schemas of the routes |
| `apps/api/src/features/schedule/schedule.routes.ts` | The endpoint of the resolution |
| `apps/api/src/features/schedule/schedule.routes.test.ts` | Its tests |
| `apps/api/src/features/nutrition/nutrition.routes.ts` | The retention and the policy of the scan |
| `apps/api/src/features/nutrition/nutrition.routes.test.ts` | Its tests |
| `apps/api/src/features/nutrition/scan/food-scan.service.ts` | The retention of the plan |

### The clients

| File | What |
| --- | --- |
| `packages/i18n/src/dictionaries/mobile-stitch.ts` | The copy of the seven screens |
| `packages/i18n/src/dictionaries/index.ts` | The registration of the dictionary |
| `apps/mobile/src/features/schedule/screens/schedule-today-screen.tsx` | The timeline of the day |
| `apps/mobile/src/features/schedule/screens/schedule-week-screen.tsx` | The week |
| `apps/mobile/src/features/schedule/components/day-timeline.tsx` | The timeline, shared by the day and the week |
| `apps/mobile/src/features/schedule/theme.ts` | The forest roles of the schedule |
| `apps/mobile/src/features/dashboard/home/components/home-missions-card.tsx` | The ring and the missions |
| `apps/mobile/src/features/dashboard/home/components/home-streak-card.tsx` | The card of the streak |
| `apps/mobile/src/features/dashboard/home/view-model.ts` | The view model of the cards |
| `apps/mobile/src/features/missions/screens/streak-screen.tsx` | The month of the calendar |
| `apps/mobile/src/features/missions/components/missions-widget.tsx` | The missions of the design |
| `apps/mobile/src/features/coach/screens/exercise-picker-screen.tsx` | The filter of the families |
| `apps/mobile/src/features/coach/screens/exercise-guide-screen.tsx` | The guide of the design |
| `apps/mobile/src/features/coach/components/exercise-guide-card.tsx` | The card of the guide |
| `apps/mobile/src/features/nutrition/screens/nutrition-scan-screen.tsx` | The viewfinder |
| `apps/mobile/src/features/nutrition/hooks/use-food-scan.ts` | The retention and the policy of the photo |
| `apps/mobile/src/features/nutrition/nutrition-scan.test.ts` | Its tests |
| `apps/mobile/src/features/coach/guide-view-model.ts` | The key of the angle of the camera |
| `apps/mobile/src/features/schedule/api.ts` | The call of the resolution |
| `apps/mobile/src/features/schedule/hooks/use-schedule.ts` | The hook of the resolution |

## 7. The validation

```
pnpm --filter @aivo/analytics test
pnpm --filter @aivo/api test
pnpm --filter @aivo/mobile test
pnpm --filter @aivo/mobile check-types
pnpm --filter @aivo/mobile lint
pnpm --filter @aivo/i18n check-types
pnpm --filter @aivo/types check-types
pnpm --filter @aivo/validation check-types
```

## 8. The risks

| Risk | How it is covered |
| --- | --- |
| The design shows a metric AIVO cannot measure | It is not shown. Nothing is invented. |
| The resolution of the conflicts moves an activity the user pinned | A locked activity is never moved, so the resolution skips it. |
| The calendar of the month shows days the server never settled | The API settles the ended days before it answers, so the states are real. |
| The card of the retention promises 30 days on a free plan | The retention comes from the entitlements of the server, so the card tells the truth. |
| A test of the design expects a color of the mockup | The tests of the app assert the roles of the theme, never the hex of a mockup. |
