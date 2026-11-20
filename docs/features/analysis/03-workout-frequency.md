> [AIVO — Analysis & Insights Feature Design](README.md) · Part 3 of 11 · [← Previous](02-weight-trend-chart.md) · [Next →](04-muscle-group-load.md)

# 22. Workout Frequency

Recommended chart:

```text
Weekly Bar Chart
```

Example:

```text
5 ┤
4 ┤          █
3 ┤     █    █     █
2 ┤ █   █    █     █
1 ┤ █   █    █     █
  └────────────────────
   W1  W2   W3    W4
```

---

# 23. Workout Duration

Calculate:

```text
Total Training Minutes

Average Session Duration

Longest Valid Session

Shortest Valid Session
```

Example:

```text
THIS WEEK

Sessions
4

Training time
182 min

Average
45.5 min/session
```

---

# 24. Training Volume

If external resistance/load is known:

```text
Training Volume =

Sets × Reps × Load
```

Example:

```text
Squat

3 sets
10 reps
60 kg

Volume:

3 × 10 × 60

= 1,800 kg
```

Training volume should primarily be compared for the same exercise.

Do not assume volume values from unrelated exercises are biomechanically equivalent.

---

# 25. Exercise Progress

Example:

```text
SQUAT VOLUME

2200 ┤                  ●
2000 ┤             ●
1800 ┤        ●
1600 ┤   ●
     └──────────────────────
       W1  W2  W3  W4
```

Possible progress metrics:

```text
Load

Volume

Reps

Valid reps

Range of motion

Tempo

Movement quality
```

---

# 26. MediaPipe Analytics

The offline Workout Coach can provide derived movement data.

Examples:

```text
Detected reps

Valid reps

Invalid reps

Joint angle range

Range of motion

Rep duration

Eccentric duration

Concentric duration

Form issues

Pose confidence
```

Analysis consumes derived data.

It should NOT require camera video.

---

# 27. Valid Rep Rate

Formula:

```text
Valid Rep Rate =

Valid Reps
/
Detected Reps

× 100
```

Example:

```text
Detected:
36

Valid:
32

Valid Rate:
88.9%
```

Handle:

```text
Detected Reps = 0
```

as insufficient data.

Never divide by zero.

---

# 28. Movement Quality

Movement Quality can combine:

```text
Valid Rep Rate

Range-of-Motion Consistency

Tempo Consistency

Form Quality

Tracking Confidence
```

Conceptual formula:

```text
Movement Quality =

ValidRepScore × 0.40

+

ROMConsistency × 0.25

+

TempoConsistency × 0.20

+

FormQuality × 0.15
```

All values should be normalized.

Example:

```text
0–100
```

This is an AIVO coaching score.

It is NOT a clinical biomechanical score.

---

# 29. Movement Quality Chart

Use:

```text
Line Chart
```

Example:

```text
100 ┤
 90 ┤                    ●
 85 ┤              ●
 80 ┤        ●
 75 ┤    ●
 70 ┤
    └────────────────────────
      S1   S2   S3   S4
```

Supporting information:

```text
Movement Quality

Current:
89

Previous:
82

Change:
+7

Trend:
Improving
```

---

# 30. Form Issue Analytics

Aggregate MediaPipe rule events.

Example:

```text
SQUAT
LAST 30 DAYS

Insufficient depth
12

Knee alignment
7

Too fast
5

Incomplete lockout
3
```

Use:

```text
Horizontal Bar Chart
```

Example:

```text
Insufficient depth ████████████ 12

Knee alignment     ███████       7

Too fast           █████         5

Lockout            ███           3
```

---

# 31. Form Issue Trend

Display whether each issue is:

```text
Improving

Stable

Getting worse

Insufficient data
```

Example:

```text
Squat Depth Issue

Previous 4 sessions:
18 occurrences

Latest 4 sessions:
7 occurrences

Trend:
Improving
```

This comparison must be calculated deterministically.

---

# 32. Session Load

When RPE exists:

```text
Session Load =

Duration Minutes
×
Session RPE
```

Example:

```text
45 min
×
7 RPE

=

315 AU
```

`AU` means arbitrary units.

This is a training-management metric, not a physiological measurement.

---

# 33. Training Load Chart

Use:

```text
Bar Chart
+
Moving Average
```

Example:

```text
1000 ┤
 900 ┤               █
 800 ┤       █       █
 700 ┤ █     █       █
 600 ┤ █     █   █   █
     └──────────────────
       W1   W2  W3  W4
```

Support:

```text
Daily load

Weekly load
```

---

[AIVO — Analysis & Insights Feature Design](README.md) · Part 3 of 11 · [← Previous](02-weight-trend-chart.md) · [Next →](04-muscle-group-load.md)
