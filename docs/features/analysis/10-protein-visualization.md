> [AIVO — Analysis & Insights Feature Design](README.md) · Part 10 of 11 · [← Previous](09-visualization-technology-stack.md) · [Next →](11-chart-performance.md)

# Protein Visualization

Use:

```text
Bar Chart
+
Target Line
```

Example:

```text
150 ┤
130 ┼──────── TARGET ──────
120 ┤ █         █
100 ┤ █    █    █
 80 ┤      █
    └─────────────────────
      M    T    W    T
```

---

# Training Load Visualization

Use:

```text
Area Chart
```

or:

```text
Bar + Moving Average
```

Example:

```text
LOAD

900 ┤               ●
800 ┤            ● / \
700 ┤       ●───●     ●
600 ┤   ●──●
500 ┤
    └──────────────────────
      W1 W2 W3 W4 W5 W6
```

Allow:

```text
7D

30D

3M

6M
```

---

# Movement Quality Visualization

Use:

```text
Line Chart
```

Example:

```text
100 ┤
 90 ┤                    ●
 85 ┤              ●
 80 ┤         ●
 75 ┤    ●
 70 ┤
    └────────────────────────

      Workout Sessions
```

Tooltip:

```text
Squat Session

Movement Quality
89 / 100

Valid Reps
92%

Main Issue
Insufficient Depth
```

---

# Form Issue Visualization

Use:

```text
Horizontal Bar
```

Example:

```text
Insufficient depth

████████████ 12


Knee alignment

███████ 7


Too fast

█████ 5
```

Do NOT use pie charts for form issue trend analysis.

Bars make comparison easier.

---

# Muscle Load Visualization

MVP:

```text
Horizontal Muscle Load Bars
```

Example:

```text
Quadriceps

██████████  HIGH


Glutes

████████░░  HIGH


Hamstrings

█████░░░░░  MODERATE


Chest

███░░░░░░░  LOW
```

Do not build a complex anatomical 3D body visualization for MVP.

---

# Future Body Heatmap

Phase 2 may introduce an anatomical body heatmap.

Architecture:

```text
Muscle Load Data
      ↓
Muscle ID Mapping
      ↓
Body SVG / Skia Model
      ↓
Dynamic Muscle Color
```

Example:

```text
quadriceps = high

glutes = high

hamstrings = medium

chest = low
```

For Mobile:

```text
Skia
```

may render the muscle overlay.

For Web:

```text
SVG
```

is preferable.

Do NOT use an AI-generated body image for analytical visualization.

Muscle regions must map deterministically to known anatomical regions.

---

# Recovery Visualization

Do not depend only on a single circular score.

Prefer:

```text
Current State
+
History
+
Reasons
```

Example:

```text
RECOVERY

Current

MODERATE

────────────────────

Mon   ● READY

Tue   ● READY

Wed   ● MODERATE

Thu   ● RECOVERY

Fri   ● MOSTLY READY
```

Reasons:

```text
High quadriceps load

Heavy workout yesterday

Protein target missed
```

---

# Tooltip System

Create one common AIVO tooltip contract.

```ts
type ChartTooltipData = {
  title: string;

  timestamp?: string;

  entries: {
    label: string;
    value: string;
    color?: string;
  }[];
};
```

Example:

```text
NOV 14

Weight
76.8 kg

7-day average
77.1 kg

Change
-0.3 kg
```

Mobile:

```text
Touch / Drag
```

Web:

```text
Hover / Focus / Touch
```

---

# Chart Theme

Charts must use AIVO design tokens.

Do NOT hardcode random colors into each feature.

Example:

```ts
const chartColors = {
  primary: "var(--aivo-primary)",

  positive: "var(--aivo-success)",

  warning: "var(--aivo-warning)",

  negative: "var(--aivo-danger)",

  neutral: "var(--aivo-neutral)",

  target: "var(--aivo-target)",

  grid: "var(--aivo-chart-grid)",
};
```

Mobile should map the same semantic names to native colors.

---

# Health Visualization Colors

Do NOT automatically interpret:

```text
Red = bad

Green = good
```

for every metric.

Example:

Weight:

```text
Weight increasing
```

may be positive for muscle-gain users and negative for fat-loss users.

Color state must depend on:

```text
User Goal
+
Metric State
```

not raw direction.

---

# Chart Accessibility

Charts must not rely only on visual presentation.

Every chart should also have a text summary.

Example:

```text
Weight

Current:
76.8 kg

30-day change:
-1.6 kg

Trend:
Decreasing
```

Web charts should support keyboard-accessible information where practical.

Mobile should expose meaningful accessibility labels.

---

[AIVO — Analysis & Insights Feature Design](README.md) · Part 10 of 11 · [← Previous](09-visualization-technology-stack.md) · [Next →](11-chart-performance.md)
