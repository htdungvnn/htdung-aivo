> [AIVO — Analysis & Insights Feature Design](README.md) · Part 11 of 11 · [← Previous](10-protein-visualization.md)

# Chart Performance

Do NOT pass unlimited historical points into rendering libraries.

Suggested resolution:

```text
7D
Daily

30D
Daily

3M
Daily / Weekly

6M
Weekly

1Y
Weekly

ALL
Monthly
```

Example:

```text
10 years of weight history

DO NOT:

Render thousands of raw measurements.

DO:

Aggregate server-side
→ monthly/weekly time series
→ chart
```

---

# Mobile Performance

Because Victory Native uses Skia/Reanimated for its current high-performance React Native stack, it is appropriate when AIVO later adds interactive gestures and denser fitness series. 【3-f49c4e】【4-eb1f60】

Avoid React rerenders on every chart gesture.

Interaction state should stay within the chart/animation system where possible.

---

# Visualization Component Boundary

Correct:

```text
Analysis API
      ↓
ChartData
      ↓
AivoWeightChart
      ↓
Victory Native / Recharts
```

Incorrect:

```text
AivoWeightChart
      ↓
Fetch D1
      ↓
Calculate moving average
      ↓
Calculate trend
      ↓
Render
```

Chart components must NEVER contain analytics business logic.

---

# Recommended Package Structure

Shared:

```text
packages/
└── analytics-types/
    ├── chart.types.ts
    ├── metric.types.ts
    └── analysis.types.ts
```

Mobile:

```text
apps/mobile/
└── features/
    └── analysis/
        ├── components/
        │   ├── charts/
        │   │   ├── WeightChart.tsx
        │   │   ├── NutritionChart.tsx
        │   │   ├── TrainingLoadChart.tsx
        │   │   ├── MovementQualityChart.tsx
        │   │   └── MuscleLoadChart.tsx
        │   │
        │   └── cards/
        │       ├── MetricCard.tsx
        │       ├── InsightCard.tsx
        │       └── RecoveryCard.tsx
        │
        └── screens/
            ├── AnalysisScreen.tsx
            ├── BodyAnalysisScreen.tsx
            ├── NutritionAnalysisScreen.tsx
            ├── WorkoutAnalysisScreen.tsx
            └── MovementAnalysisScreen.tsx
```

Web:

```text
apps/web/
└── features/
    └── analysis/
        ├── charts/
        │   ├── WeightChart.tsx
        │   ├── NutritionChart.tsx
        │   ├── TrainingLoadChart.tsx
        │   └── MovementQualityChart.tsx
        │
        └── components/
```

Chart renderer is platform-specific.

Analytics contracts remain shared.

---

# Visualization Engineering Rules

1. Mobile charts should use Victory Native.
2. Web charts should use shadcn/ui Chart + Recharts.
3. Do not use WebView charts on mobile.
4. Do not calculate metrics inside chart components.
5. Mobile and web must consume the same normalized data contracts.
6. Keep visualization code platform-specific.
7. Keep analytics math platform-independent.
8. Downsample/aggregate historical datasets before rendering.
9. Every chart requires an empty state.
10. Every chart requires a loading state.
11. Every chart requires an error state.
12. Every chart needs a textual summary for accessibility.
13. Chart colors must use semantic AIVO design tokens.
14. Metric meaning determines status color, not raw direction alone.
15. Tooltips must use consistent formatting.
16. Units must come from normalized Analytics data.
17. Do not use AI-generated graphics for analytical charts.
18. Anatomical muscle visualizations must use deterministic mappings.
19. Verify Expo SDK compatibility before installing Victory Native dependencies.
20. Do not expose chart-library-specific types outside visualization components.

---

# Appendix A. Implementation Notes (2026-11-14)

This section records the differences between the implementation and the
specification above, and the reasons for those differences. The complete
implementation notes live in `docs/features/analysis/implementation.md`.

## A.1 Architecture Placement

```text
packages/types/src/analysis.ts              Shared contracts
packages/validation/src/analysis.ts         Request validation
packages/analytics/src/*                   The pure calculation layer
apps/api/src/db/repositories/body.repository.ts   The measurements of the weight
apps/api/src/features/analysis/             Domain layer + route layer
apps/api/src/features/body/                The endpoints of the measurements
apps/web/src/features/analysis/             The dashboard and the charts
apps/mobile/src/features/analysis/          The screen and the charts
packages/i18n/src/dictionaries/analysis.ts  The copy, in `vi` and `en`
```

The dependency direction stays `mobile / web → API → service → repository → D1`.
The clients never calculate a metric, a trend or a moving average.

## A.2 Differences From The Specification

1. **The route prefix is `/analysis`, not `/api/analysis`.** The API is mounted
   at the root of the Worker, so the routes are `/analysis/*` and
   `/body/measurements`. The clients build the url from `API_BASE_URL`, so the
   prefix never appears in the clients.
2. **The measurements live in the `body_weight_measurement` table.** The
   measurements are data, so the body feature owns them and the analysis only
   reads them through the repository. The migration is
   `apps/api/migrations/0005_aivo_analysis.sql`.
3. **The timezone of the client travels with the request.** The `tz` query
   parameter carries the IANA timezone of the calendar of the client, because
   the server cannot know the calendar of the user. The server never uses its
   own timezone.
4. **The charts live next to the feature that uses them.** The specification
   suggests a `packages/ui-mobile/charts` folder, but the charts of the mobile
   app depend on `victory-native` and on `@shopify/react-native-skia`, which are
   native dependencies of the app. A shared package would force the web app to
   install them as well. Both clients keep their own wrapper, so the feature
   screens still never see a library type.
5. **The mobile charts use a slot per series.** Victory Native infers the keys
   of the axes from the shape of the data, so the rows of a chart carry a fixed
   set of columns (`s0` to `s3`) instead of the id of the series. The mapping
   lives in `apps/mobile/src/features/analysis/charts/chart-data.ts`.
6. **The goal progress is measured against the weight of the onboarding.** The
   origin of the goal is read from the profile of the onboarding, and it falls
   back to the oldest measurement of the user when the profile does not carry
   one.
7. **The insights are written by the server.** The copy of an insight is part
   of the response of the API, so the web and the mobile app show the same
   sentence and the AI Coach can reuse it.
8. **Not implemented in the MVP**: the body heatmap, the per-muscle anatomical
   view, the step and activity trends, the habit consistency, the exercise
   progress of a single exercise and the downsampling of long ranges. The
   contracts of these metrics are reserved in `packages/types`, so the clients
   never have to change when they arrive.

---

[AIVO — Analysis & Insights Feature Design](README.md) · Part 11 of 11 · [← Previous](10-protein-visualization.md)
