> [AIVO — Analysis & Insights Feature Design](README.md) · Part 2 of 11 · [← Previous](01-overview.md) · [Next →](03-workout-frequency.md)

# 10. Weight Trend Chart

Use:

```text
Line Chart
```

Series:

```text
Raw Weight

7-Day Moving Average

Target Weight
```

Example:

```text
80 ┤ ●
   │   ●
79 ┤     ●
   │        ●
78 ┤           ●
   │              ●
77 ┤                 ●
   │
76 ┼---------------- TARGET
   └────────────────────────
     W1  W2  W3  W4
```

Raw weight should be visually lighter than the trend line.

---

# 11. 7-Day Moving Average

Formula:

```text
MA7 =
Sum of available measurements
during the previous 7 days
/
Number of valid measurements
```

Do not fabricate missing measurements.

If multiple measurements exist on the same date, recommended MVP rule:

```text
Use latest valid measurement
for that local calendar day.
```

---

# 12. BMI

Formula:

```text
BMI =
weightKg / heightMeters²
```

Example:

```text
Weight:
76.8 kg

Height:
1.75 m

BMI:
76.8 / (1.75 × 1.75)

≈ 25.08
```

BMI is only one general body metric.

Do not use it to diagnose a medical condition.

---

# 13. Goal Progress

For weight loss:

```text
Progress =

(Start Weight - Current Weight)
/
(Start Weight - Target Weight)

× 100
```

Example:

```text
Start:
80 kg

Current:
76 kg

Target:
72 kg

Progress:
50%
```

UI:

```text
80 KG            76 KG             72 KG
START             NOW              TARGET

██████████░░░░░░░░░░

50%
```

Display progress may be clamped:

```text
0–100%
```

Keep real values internally.

---

# 14. Nutrition Analytics

Nutrition analytics includes:

```text
Daily calories

Average calories

Calorie target adherence

Protein

Protein target adherence

Carbohydrates

Fat

Macro distribution

Meal frequency

Logged-day consistency

Calorie target balance

Nutrition streak
```

---

# 15. Daily Calorie Balance

Formula:

```text
Calorie Target Balance =

Consumed Calories
-
Target Calories
```

Example:

```text
Consumed:
1,820 kcal

Target:
1,900 kcal

Balance:
-80 kcal
```

This represents difference from AIVO target.

It must NOT automatically be interpreted as physiological energy deficit because energy expenditure is a separate calculation.

---

# 16. Calories Chart

Use:

```text
Bar Chart
+
Target Line
```

Example:

```text
2200 ┤
2000 ┤          █
1900 ┼──────── TARGET ─────────
1800 ┤ █    █       █
1600 ┤      █              █
     └───────────────────────
       M T W T F S S
```

Each day should support:

```text
Within target range

Below target range

Above target range

Insufficient data
```

---

# 17. Calorie Adherence

Do not require exact target matching.

Example configurable range:

```text
Target ±5%
```

For:

```text
Target:
1,900 kcal
```

range:

```text
Minimum:
1,805 kcal

Maximum:
1,995 kcal
```

Formula:

```text
Adherence =

Days Within Target Range
/
Days With Sufficient Nutrition Data

× 100
```

Example:

```text
Tracked days:
7

Within target:
6

Adherence:
85.7%
```

---

# 18. Protein Analytics

Calculate:

```text
Daily protein

Average protein

Target protein

Protein target difference

Protein adherence
```

Example:

```text
PROTEIN

Average
121 g/day

Target
130 g/day

Difference
-9 g/day

Target reached
5 / 7 tracked days
```

---

# 19. Macro Distribution

Possible visualization:

```text
Stacked Bar
```

Example:

```text
Mon ███████PPPPCCCCCCCCFFFF

Tue █████PPPPPCCCCCCCCCCFFF

Wed ███████PPPCCCCCCCFFFFFF
```

where:

```text
P = Protein
C = Carbohydrate
F = Fat
```

A donut chart may be used for one selected day.

For time comparison prefer stacked bars.

---

# 20. Workout Analytics

Calculate:

```text
Sessions planned

Sessions completed

Workout completion rate

Total training duration

Average workout duration

Sets

Reps

Exercise frequency

Training streak

Training volume

Session load

Muscle-group load

Workout consistency
```

---

# 21. Workout Completion

Formula:

```text
Completion Rate =

Completed Planned Sessions
/
Planned Sessions

× 100
```

Example:

```text
Planned:
5

Completed:
4

Completion:
80%
```

Spontaneous workouts should be stored separately from scheduled-workout adherence calculations.

---

[AIVO — Analysis & Insights Feature Design](README.md) · Part 2 of 11 · [← Previous](01-overview.md) · [Next →](03-workout-frequency.md)
