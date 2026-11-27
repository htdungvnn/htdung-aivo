# Analysis & Insights — Implementation Notes

> Feature: Analysis & Insights
> Specification: [`docs/features/analysis/README.md`](README.md)
> Status: Implemented

This document records how the Analysis & Insights feature was built, where the
implementation lives and every place where the implementation deviates from
the specification.

---

## 1. What was built

The Analysis & Insights feature is the numerical intelligence layer of AIVO.
It turns the raw measurements of a user into trends, goal progress, recovery
estimates and insights.

Every number is calculated by deterministic code. The AI Coach may explain a
number afterwards, but it never produces one.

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
| Contracts | `packages/types/src/analysis.ts` | The shared shapes of the analysis. |
| Validation | `packages/validation/src/analysis.ts` | The shared request validation. |
| Calculation | `packages/analytics/src/*` | The pure functions that calculate every metric. |
| Persistence | `apps/api/src/db/repositories/body.repository.ts` | The measurements of the weight. |
| API | `apps/api/src/features/analysis/*` | The endpoints that read and assemble the overview. |
| API | `apps/api/src/features/body/*` | The endpoints that record and read the measurements. |
| Web | `apps/web/src/features/analysis/*` | The dashboard and the charts. |
| Mobile | `apps/mobile/src/features/analysis/*` | The screen and the charts. |
| Copy | `packages/i18n/src/dictionaries/analysis.ts` | The words of the analysis, in `vi` and `en`. |

---

## 2. The calculation layer

`packages/analytics` is a pure package. It has no dependency on the database,
on the API or on a chart library, and every function is a pure function of its
arguments.

| Module | Responsibility |
| ------ | -------------- |
| `period.ts` | Resolves a period or an explicit range into the days of the user. |
| `body.ts` | The weight, the change, the body mass index, the moving average and the goal progress. |
| `nutrition.ts` | The averages and the adherence of the calories, the protein and the macros. |
| `workout.ts` | The sessions, the duration, the load and the completion. |
| `movement.ts` | The quality of the movement and the valid repetitions. |
| `recovery.ts` | The recovery state, per muscle group and overall. |
| `trends.ts` | The comparison of a period with the period before it. |
| `insights.ts` | The insights, built from the evidence of the metrics. |
| `charts.ts` | The normalized chart series. |

### 2.1 The rules the layer follows

- **Missing data stays missing.** A metric that could not be calculated is
  `null`. It is never replaced by a zero.
- **A trend needs two periods.** The comparison of a period with the period
  before it needs measurements in both of them. Without the baseline there is
  no trend.
- **A percentage needs a baseline.** When the baseline is zero or missing, the
  trend falls back to the absolute difference.
- **A goal is measured against its own origin.** The progress of a goal starts
  at the weight the goal started from, not at the first measurement of the
  period that is being looked at.

---

## 3. The API

### 3.1 The endpoints

```text
POST /body/measurements
GET  /body/measurements

GET  /analysis/overview
GET  /analysis/body
GET  /analysis/nutrition
GET  /analysis/workouts
GET  /analysis/movement
GET  /analysis/recovery
GET  /analysis/insights
```

All of them require an authenticated caller, and every endpoint returns the
typed response of `packages/types`.

### 3.2 The query of the analysis

```text
GET /analysis/overview?period=30d&tz=Asia/Ho_Chi_Minh
```

- `period` is one of `7d`, `30d`, `3m`, `6m`, `1y` and `all`. The default is
  `30d`.
- `from` and `to` request an explicit range instead of a named period. The
  two are mutually exclusive: a request either names a period or gives a
  range, never both.
- `tz` is the IANA timezone of the calendar of the client. The server never
  uses its own timezone, because a day of the diary is a day of the user.

### 3.3 The storage

The migration `apps/api/migrations/0005_aivo_analysis.sql` creates the table
`body_weight_measurement`:

```sql
CREATE TABLE body_weight_measurement (
  ...
  UNIQUE (user_id, measured_at)
);
```

The unique index keeps a double submission from creating two measurements for
the same moment.

---

## 4. The clients

### 4.1 Web

The dashboard lives in `apps/web/src/features/analysis/analysis-dashboard.tsx`
and reads the overview through `apps/web/src/features/analysis/api.ts`.

The charts are built on `recharts` and are wrapped in components of AIVO, so
the feature screens never touch a Recharts type:

```text
apps/web/src/features/analysis/charts/
├── aivo-line-chart.tsx
├── aivo-bar-chart.tsx
├── aivo-progress-chart.tsx
└── chart-data.ts
```

### 4.2 Mobile

The screen lives in
`apps/mobile/src/features/analysis/screens/analysis-screen.tsx` and reads the
overview through `apps/mobile/src/features/analysis/api.ts`.

The charts are built on `victory-native` and are wrapped in the same way:

```text
apps/mobile/src/features/analysis/charts/
├── aivo-line-chart.tsx
├── aivo-bar-chart.tsx
├── aivo-meter.tsx
├── aivo-ring.tsx
├── chart-data.ts
└── chart-font.ts
```

The screen is registered in `apps/mobile/src/app/progress/analysis.tsx` and
protected in `apps/mobile/src/app/_layout.tsx`.

### 4.3 The shared contract

Both clients consume the same `ChartSeries` and `ChartPoint` of
`packages/types`. The clients pivot the series into the shape their chart
library reads, but they never calculate a value of their own.

### 4.4 The forest style of the assistant (2026-11-23)

The analysis screen is one of the two peer views of the "Trợ lý AI"
destination. The other one is the chat. Both were restyled with the deep
forest palette of the Stitch design, the same tokens the home screen and the
plan screen already use.

The palette comes from one place:

| Token | Value | Use |
| ----- | ----- | --- |
| `canvas` | `#081610` | The background of the screen. |
| `surface` | `#14231C` | The card of a block. |
| `surfaceLow` | `#101E18` | The background of a chart. |
| `surfaceHigh` | `#1E2D26` | The input box, the chip. |
| `surfaceLowest` | `#04110B` | The well of a chart. |
| `brand` | `#4EDEA3` | The accent, the active tab. |
| `brandSurface` | `#10B981` | The button of the input. |
| `onBrand` | `#003824` | The ink of an accent surface. |
| `line` | `#3C4A42` | The border of a card. |
| `ink` | `#D5E7DC` | The text. |
| `muted` | `#BBCABF` | The secondary text. |
| `danger` | `#FFB4AB` | The alert. |

The tokens live in `packages/theme/src/home-colors.ts` as the `HomePalette`
of `@aivo/theme`, and `homePaletteFor` resolves the palette of a theme. The
mobile client reads them through `useAssistantColors` of
`apps/mobile/src/features/coach/assistant/theme.ts`.

The screens are thin. Every number of the analysis screen comes from
`packages/analysis-content/src/report.ts`, a pure function that turns the
overview of the API into the blocks of the screen:

```text
packages/analysis-content/src/report.ts
└── reportOf(locale, overview) → {
      body: BodyBlock,
      nutrition: NutritionBlock,
      workout: WorkoutBlock,
    }
```

The rule of the repository holds: **no component calculates a metric.** The
gauge of the calories, the remaining weight and the formatted difference of
the body are decided by the view model, not by a screen. The suite
`apps/mobile/src/features/analysis/analysis-screen.test.ts` pins the
boundary: the screen reads the report and never formats a number of its own.

The recovery state of the workout block is a state of the user, so the screen
writes it from the key of the server instead of hard-coding "ready".

The components of the blocks live in
`apps/mobile/src/features/analysis/components/`:

| Component | Role |
| --------- | ---- |
| `report-card.tsx` | The card of a block, with the icon and the badge. |
| `report-tile.tsx` | A metric of the 2x2 grid. |
| `report-gauge.tsx` | The dial of the calories, drawn with `react-native-svg`. |
| `report-chart.tsx` | The well of a chart, with the legend and the target line. |
| `report-insight.tsx` | An insight, with the border of its kind. |

The header of the destination is `AssistantHeader`
(`apps/mobile/src/features/coach/assistant/components/assistant-header.tsx`).
It replaces `CoachSegments` and holds the two tabs of the assistant, with the
forest palette, and the avatar of the profile. The old `coach-segments.tsx`
is deleted.

---

## 5. The tests

| Suite | Location |
| ----- | -------- |
| Calculation | `packages/analytics/src/*.test.ts` |
| Validation | `packages/validation/src/analysis.test.ts` |
| API | `apps/api/src/features/analysis/*.test.ts`, `apps/api/src/features/body/*.test.ts` |
| Web | `apps/web/src/features/analysis/analysis-dashboard.test.tsx` |
| Web browser | `apps/web/e2e/analysis.spec.ts` |
| Mobile | `apps/mobile/src/features/analysis/**/*.test.ts` |
| The report of the overview | `packages/analysis-content/src/report.test.ts` |
| The boundary of the screen | `apps/mobile/src/features/analysis/analysis-screen.test.ts` |
| The relative time of a conversation | `packages/i18n/src/relative-time.test.ts` |

---

## 6. The deviations from the specification

Every deviation below is deliberate. The specification is the contract of the
product, so a deviation has to be visible.

### 6.1 The route prefix is `/analysis`, not `/api/analysis`

The specification writes the endpoints as `/api/analysis/*`. The API is
mounted at the root of the Worker, so the routes are `/analysis/*`. The web
and the mobile clients build the url from `API_BASE_URL`, so the prefix never
appears in the clients.

### 6.2 The measurements live in `body_weight_measurement`

The specification discusses the body measurements as part of the analysis. The
measurements are data, so they are owned by the body feature and stored in
their own table. The analysis reads them through the repository of the body
feature and never writes them.

### 6.3 The timezone travels with the request

The specification buckets the measurements into the days of the user. The
timezone of the calendar of the client is sent as the `tz` query parameter,
because the server cannot know the calendar of the user.

### 6.4 The charts live in the feature folders, not in a shared package

The specification suggests a `packages/ui-mobile/charts` folder. The charts
of the mobile app depend on `victory-native` and on `react-native-skia`,
which are native dependencies of the app. A shared package would force the
web app to install them as well. The charts therefore live next to the
feature that uses them, and both clients keep their own wrapper, so the
feature screens still never see a library type.

### 6.5 The mobile charts use a slot per series

Victory Native infers the keys of the axes from the shape of the data, so the
rows of a chart carry a fixed set of columns (`s0` to `s3`) instead of the id
of the series. `apps/mobile/src/features/analysis/charts/chart-data.ts` maps
the series onto the slots and keeps the id of every series next to its slot.

### 6.5a The app installs one Skia, never two

The app depends on `react-native-skia` and on `victory-native`, and Victory
Native 43 depends on `react-native-skia` itself. The app must therefore
import the unscoped `react-native-skia` and must not add
`@shopify/react-native-skia` back.

The scoped and the unscoped packages are two copies of the same library, and
both register the native view `SkiaPictureView` through the codegen of React
Native. With both installed, the generated
`RCTThirdPartyComponentsProvider` holds the same key twice, the dictionary of
the components cannot be built, and the app dies on launch with
`attempt to insert nil object from objects[7]`.

Two guards keep this out:

1. `apps/mobile/package.json` lists `react-native-skia` and never lists
   `@shopify/react-native-skia`.
2. The lockfile must resolve one Skia. `pnpm why @shopify/react-native-skia`
   must print nothing.

After any change to these dependencies, reinstall the CocoaPods of the app and
check that the pod lock of the app holds a single `react-native-skia` pod, then
check that the generated `RCTThirdPartyComponentsProvider` of the app lists
`SkiaPictureView` exactly once.

### 6.6 The goal progress uses the weight of the onboarding

The progress of a goal is measured against the weight the goal started from.
That weight is read from the profile of the onboarding, and it falls back to
the oldest measurement of the user when the profile does not carry one.

### 6.7 The app stays on Skia 2, because Skia 3 breaks the iOS build

The app depends on `react-native-skia` `2.15.7`, and it must not move to Skia 3
while `expo-mediapipe-pose` is installed.

Skia 3 renders with Graphite, which draws through Dawn, the WebGPU
implementation. Dawn and MediaPipe each bundle their own Abseil, and the two
copies do not agree on the layout of `raw_hash_set`: Dawn reads the H2 marker
of the control byte at bit 23, MediaPipe at bit 20. The linker keeps one copy
of the library, so the code of the other reads a control byte with the wrong
bit positions.

Dawn builds its map of the toggles when the first GPU is created, and the
corrupted map makes the allocator see a pointer that was never allocated:

```
*** ___BUG_IN_CLIENT_OF_LIBMALLOC_POINTER_BEING_FREED_WAS_NOT_ALLOCATED
    absl::container_internal::PrepareInsertSmallNonSoo
    dawn::native::TogglesInfo::EnsureToggleNameToEnumMapInitialized
    dawn::native::InstanceBase::Create
    RNSkia::DawnContext::DawnContext
    RNSkia::JsiSkApi::getGpu
```

The process aborts with `SIGABRT` and the app dies on launch. Skia 2 renders
with Ganesh and ships no Dawn at all, so there is only ever one Abseil in the
binary and the two libraries never meet.

Three guards keep this out:

1. `apps/mobile/package.json` pins `react-native-skia` to a version of the 2
   line.
2. The lockfile must resolve no Dawn. `pnpm why react-native-webgpu-dawn` must
   print nothing, and `grep -c dawn apps/mobile/ios/Podfile.lock` must print
   `0`.
3. Nothing may read `Skia.gpu`. The API only exists in Skia 3, and reading it
   is what creates the Dawn instance that crashes.

The constraint is removed when either library drops its bundled Abseil, or
when the app stops using one of them. A future bump of `react-native-skia` to
the 3 line must therefore be treated as a breaking change and checked against
MediaPipe before it reaches `main`.

---

## 7. How to verify

```bash
pnpm lint
pnpm check-types
pnpm test
pnpm build
```

The browser suite needs the web app to be built, because it runs against the
preview server:

```bash
pnpm --filter web build
pnpm --filter web test:e2e
```

The local database needs the migrations:

```bash
pnpm --filter api db:migrate:local
```

## Localized training minutes (2026-11 review fix)

The training duration of the workout metrics renders through
`analysis.metric.minutesValue` ("{minutes} phút" / "{minutes} min") instead of
a hard-coded "min".

## The insights are described, not written (2026-11-21)

The insight engine used to return the title and the message of an insight as
plain English strings, and the dashboard, the analysis screen and the API
printed them as they were. A Vietnamese user read
`"Protein consistency is below target"` under a Vietnamese title.

The insights follow the rule of the repository now: **the API never returns a
user facing sentence.** An insight carries a `CopyDescriptor` — the key of the
sentence and the numbers it is based on — and the client writes the words.

- `CopyDescriptor` lives in `packages/types/src/copy.ts`.
- The words live in `packages/i18n/src/dictionaries/engine-copy.ts`, under
  the `engineCopy.analysis.*` keys, in `vi` and in `en`.
- `copyText` of `@aivo/i18n` renders a descriptor in the locale of the
  client. The dashboard and the analysis screen of both clients use it.
- The label of a chart series follows the same rule: `ChartSeries` carries a
  `labelKey` and never a label, so the legend of a chart is translated.
- The suite `apps/api/src/features/weekly-report/engine-keys.test.ts` proves
  that every key the engine emits exists in both languages.
