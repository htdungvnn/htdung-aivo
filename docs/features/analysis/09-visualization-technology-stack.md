> [AIVO — Analysis & Insights Feature Design](README.md) · Part 9 of 11 · [← Previous](08-phase-2.md) · [Next →](10-protein-visualization.md)

# Visualization Technology Stack

AIVO uses platform-specific chart rendering while sharing the same analytics data contracts.

```text
                    Analysis API
                         │
                         ▼
                  ChartData Contract
                         │
               ┌─────────┴─────────┐
               │                   │
               ▼                   ▼
          Expo Mobile          Next.js Web
               │                   │
               ▼                   ▼
        Victory Native          shadcn/ui
               │                   │
               ▼                   ▼
        React Native Skia         Recharts
```

The analytics calculation layer must remain independent from chart libraries.

---

## Mobile Chart Library

For the Expo React Native application use:

```text
victory-native
```

Victory Native is the preferred mobile visualization library for AIVO.

Its current architecture uses:

```text
D3
+
Skia
+
Reanimated
+
Gesture Handler
```

This makes it suitable for interactive fitness analytics such as:

- Weight trends
- Workout history
- Training load
- Movement quality
- Calories
- Protein
- Steps
- Muscle load
- Recovery trends
- Interactive tooltips
- Touch/scrubbing through historical data

Do NOT use a WebView-based web chart library for AIVO mobile analytics.

---

## Mobile Rendering Stack

```text
Victory Native
      ↓
Skia
      ↓
GPU Rendering
```

Interactions:

```text
Touch
   ↓
Gesture Handler
   ↓
Victory Native
   ↓
Reanimated
   ↓
Tooltip / Crosshair / Selection
```

---

## Mobile Dependencies

Use versions compatible with the AIVO Expo SDK.

Conceptually:

```bash
pnpm add victory-native
```

Native dependencies include:

```text
Skia

Reanimated

Worklets

Gesture Handler
```

When installing these dependencies in Expo, prefer:

```bash
npx expo install <package>
```

where applicable so Expo selects versions compatible with the current SDK.

Do NOT blindly copy dependency versions from this feature document.

The coding agent must inspect the current Expo SDK and dependency compatibility first.

---

## Mobile Chart Components

Create reusable AIVO components around Victory Native.

Suggested:

```text
packages/ui-mobile/
└── charts/
    ├── AivoLineChart.tsx
    ├── AivoBarChart.tsx
    ├── AivoAreaChart.tsx
    ├── AivoStackedBarChart.tsx
    ├── AivoProgressChart.tsx
    ├── AivoChartTooltip.tsx
    └── chart.types.ts
```

Do NOT expose Victory Native-specific types to business features.

Feature screens should use AIVO chart contracts.

For example:

```tsx
<AivoLineChart series={weightSeries} target={72} unit="kg" />
```

instead of accessing Victory primitives throughout the application.

---

# Web Chart Library

For the Next.js application use:

```text
shadcn/ui Chart
+
Recharts
```

shadcn/ui's Chart components use Recharts underneath while providing AIVO-friendly composition and theme integration. 【1-d3fb4f】【2-68a722】

Architecture:

```text
Next.js
   ↓
shadcn/ui Chart
   ↓
Recharts
   ↓
SVG
```

Use this for:

- Line charts
- Bar charts
- Area charts
- Stacked charts
- Tooltips
- Legends
- Responsive desktop dashboards

---

## Web Dependencies

```bash
pnpm add recharts
```

If the AIVO web app already uses shadcn/ui:

```bash
pnpm dlx shadcn@latest add chart
```

The current shadcn Chart component uses Recharts v3. 【1-d3fb4f】

---

# Shared Chart Contract

Mobile and web MUST consume the same normalized analytics data.

Do NOT share chart rendering components between platforms.

Share:

```text
Data Types

Metric Types

Chart Series

Formatting Rules

Color Tokens

Units
```

Platform-specific implementation:

```text
Mobile
→ Victory Native

Web
→ Recharts
```

Example:

```ts
export type ChartDataPoint = {
  timestamp: string;
  value: number | null;
};

export type ChartSeries = {
  id: string;
  label: string;
  unit: string;
  data: ChartDataPoint[];
};
```

Advanced contract:

```ts
export type ChartDefinition = {
  type: "line" | "bar" | "area" | "stacked-bar";

  series: ChartSeries[];

  target?: {
    value: number;
    label?: string;
  };

  yDomain?: {
    min?: number;
    max?: number;
  };
};
```

Analysis API should return data that can be mapped into this contract.

---

# Chart Selection by Metric

Use the following default visualizations.

| Metric            | Visualization  | Mobile         | Web      |
| ----------------- | -------------- | -------------- | -------- |
| Weight            | Line           | Victory Native | Recharts |
| Weight MA7        | Line           | Victory Native | Recharts |
| Goal progress     | Progress bar   | Native UI      | shadcn   |
| Calories          | Bar + target   | Victory Native | Recharts |
| Protein           | Bar            | Victory Native | Recharts |
| Macros            | Stacked bar    | Victory Native | Recharts |
| Workout sessions  | Bar            | Victory Native | Recharts |
| Training duration | Bar            | Victory Native | Recharts |
| Training load     | Area/Bar       | Victory Native | Recharts |
| Movement quality  | Line           | Victory Native | Recharts |
| Valid rep rate    | Line           | Victory Native | Recharts |
| Form issues       | Horizontal bar | Victory Native | Recharts |
| Steps             | Bar            | Victory Native | Recharts |
| Recovery          | Line/State     | Victory Native | Recharts |
| Muscle load       | Horizontal bar | Victory Native | Recharts |

---

# Weight Visualization

Use:

```text
Line Chart
```

Series:

```text
Raw Weight

7-Day Moving Average

Goal
```

Concept:

```text
Weight

80 ┤ ●
79 ┤   ●
78 ┤      ●
77 ┤         ●──●
76 ┤              ●
75 ┤
74 ┼────────────────────
   └──────────────────────
     Nov 1        Nov 30

──── Actual

━━━━ 7-day trend

- - - Goal: 72 kg
```

Recommended interaction:

```text
Touch chart
      ↓
Crosshair
      ↓
Nearest point
      ↓
Tooltip

76.8 kg
Nov 14
```

---

# Calorie Visualization

Use:

```text
Daily Bar Chart
+
Calorie Target
```

Concept:

```text
2200 ┤
2000 ┤             █
1900 ┼────────── TARGET ───────
1800 ┤ █      █         █
1600 ┤    █
     └──────────────────────────
      Mon Tue Wed Thu Fri
```

Tooltip:

```text
Wednesday

Calories
1,760 kcal

Target
1,900 kcal

Difference
-140 kcal
```

---

[AIVO — Analysis & Insights Feature Design](README.md) · Part 9 of 11 · [← Previous](08-phase-2.md) · [Next →](10-protein-visualization.md)
