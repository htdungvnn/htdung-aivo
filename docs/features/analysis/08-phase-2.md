> [AIVO — Analysis & Insights Feature Design](README.md) · Part 8 of 11 · [← Previous](07-insights-vs-recommendations.md) · [Next →](09-visualization-technology-stack.md)

# 78. Phase 2

Potential additions:

```text
Apple Health

Android Health Connect

Sleep trends

Heart rate

Resting heart rate

HRV

Wearable workout sync

Long-term strength progression

Personal records

Habit analytics

Weekly reports

Monthly reports

Anatomical muscle heatmap

Advanced recovery analytics
```

---

# 79. Correlation Is Not Causation

Example:

```text
Weight decreased during weeks
when workout frequency increased.
```

Analysis can report:

```text
Your workout frequency increased while
your weight trend moved downward.
```

It should NOT automatically claim:

```text
Your increased workout frequency caused
your weight loss.
```

Analysis must avoid unsupported causal conclusions.

---

# 80. Engineering Rules

Implementation MUST:

1. Use deterministic formulas.
2. Never use AI as the source of truth for numbers.
3. Read source data from the owning domain.
4. Never duplicate primary data ownership.
5. Keep missing data missing.
6. Apply user timezone to daily aggregation.
7. Compare equivalent time periods.
8. Protect every ratio against division by zero.
9. Keep thresholds configurable.
10. Store evidence for insights.
11. Calculate data completeness.
12. Expose confidence for estimated states.
13. Use normalized chart contracts.
14. Aggregate large time-series data.
15. Recalculate analytics after historical edits.
16. Keep calculations outside UI components.
17. Keep calculations outside chart components.
18. Keep AI outside deterministic calculations.
19. Authenticate every analytics request.
20. Test every important formula.
21. Never invent missing measurements.
22. Never present coaching analytics as medical diagnosis.

---

# 81. Cursor / Agent Rules

When implementing this feature, the coding agent MUST:

1. Read this entire document first.
2. Inspect current AIVO domain structure.
3. Reuse existing Profile domain.
4. Reuse existing Nutrition domain.
5. Reuse existing Workout domain.
6. Reuse MediaPipe-derived workout data.
7. Reuse authentication.
8. Reuse shared date/time utilities.
9. Keep calculation functions pure where practical.
10. Write formula unit tests.
11. Keep chart components presentation-only.
12. Keep threshold configuration outside UI.
13. Validate API schemas.
14. Add loading states.
15. Add empty states.
16. Add error states.
17. Test mobile layouts.
18. Never add AI calls inside metric functions.
19. Never query AI to calculate chart values.
20. Update this document if architecture materially changes.

---

# 82. Implementation Order

```text
1. Analysis types

2. Metric registry

3. Date/time aggregation

4. Body metrics

5. Nutrition metrics

6. Workout metrics

7. MediaPipe movement metrics

8. Training-load metrics

9. Muscle-load metrics

10. Trend engine

11. Period comparison

12. Recovery state

13. Insight engine

14. Analysis APIs

15. Daily metric projection

16. Cache

17. Overview UI

18. Body charts

19. Nutrition charts

20. Workout charts

21. Movement charts

22. Recovery UI

23. AI Coach integration

24. End-to-end tests
```

---

# 83. Definition of Done

## Data

- [ ] Source data remains owned by the original domain.
- [ ] User timezone is respected.
- [ ] Missing data remains missing.
- [ ] Historical edits trigger recalculation.
- [ ] Derived analytics can be rebuilt.

## Body

- [ ] Current weight works.
- [ ] Weight change works.
- [ ] Weight trend works.
- [ ] 7-day moving average works.
- [ ] BMI works.
- [ ] Goal progress works.

## Nutrition

- [ ] Daily calories work.
- [ ] Average calories work.
- [ ] Protein averages work.
- [ ] Calorie adherence works.
- [ ] Protein adherence works.
- [ ] Nutrition charts work.

## Workout

- [ ] Workout frequency works.
- [ ] Workout duration works.
- [ ] Workout completion works.
- [ ] Session load works.
- [ ] Training volume works when load exists.
- [ ] Workout charts work.

## Movement

- [ ] MediaPipe metrics can be analyzed.
- [ ] Valid rep rate works.
- [ ] Movement quality works.
- [ ] Form issues can be aggregated.
- [ ] Form issue trend works.
- [ ] Exercise progress works.

## Muscle State

- [ ] Exercise-to-muscle contribution config exists.
- [ ] Muscle load works.
- [ ] Muscle load UI works.

## Recovery

- [ ] Basic recovery calculation works.
- [ ] Recovery state works.
- [ ] Confidence is exposed.
- [ ] Missing recovery inputs are visible.

## Insights

- [ ] Insights come from deterministic evidence.
- [ ] Evidence is stored.
- [ ] Insights have priority.
- [ ] Overview only shows important insights.

## Charts

- [ ] Line chart exists.
- [ ] Bar chart exists.
- [ ] Stacked bar exists if required by MVP.
- [ ] Progress bar exists.
- [ ] Target lines work.
- [ ] Tooltip works.
- [ ] Loading state works.
- [ ] Empty state works.
- [ ] Error state works.
- [ ] Charts work on mobile.
- [ ] Charts work on web.

## AI Coach

- [ ] Coach consumes calculated Analysis data.
- [ ] Coach does not recalculate deterministic metrics.
- [ ] Coach cannot invent missing measurements.
- [ ] Coach receives confidence information.
- [ ] Coach receives recovery state.
- [ ] Coach receives muscle load.
- [ ] Coach receives nutrition state.
- [ ] Coach receives workout state.
- [ ] Coach receives movement state.
- [ ] Coach recommendations follow deterministic eligibility rules.

---

# 84. Final System Architecture

```text
                 ┌─────────────────┐
                 │      USER       │
                 └────────┬────────┘
                          │
          ┌───────────────┼───────────────┐
          │               │               │
          ▼               ▼               ▼
       PROFILE         NUTRITION        WORKOUT
          │               │               │
          │               │               ▼
          │               │          MEDIAPIPE
          │               │               │
          └───────────────┼───────────────┘
                          │
                          ▼
                ┌─────────────────┐
                │ NORMALIZED DATA │
                └────────┬────────┘
                         │
                         ▼
                ┌─────────────────┐
                │   CALCULATION   │
                │     ENGINE      │
                └────────┬────────┘
                         │
             ┌───────────┼────────────┐
             │           │            │
             ▼           ▼            ▼
          METRICS      TRENDS        STATE
             │           │            │
             └───────────┼────────────┘
                         │
                         ▼
                ┌─────────────────┐
                │ INSIGHT ENGINE  │
                └────────┬────────┘
                         │
            ┌────────────┴────────────┐
            │                         │
            ▼                         ▼
    ┌────────────────┐       ┌────────────────┐
    │ ANALYSIS UI    │       │   AI COACH     │
    │                │       │                │
    │ Charts         │       │ Explanation    │
    │ Trends         │       │ Recommendation │
    │ Information    │       │ Meal           │
    │ Progress       │       │ Exercise       │
    └────────────────┘       └───────┬────────┘
                                     │
                                     ▼
                              ┌──────────────┐
                              │ USER ACTION  │
                              └──────────────┘
```

---

# 85. Responsibility Boundary

This boundary must remain clear.

## Analysis Engine

Responsible for:

```text
Facts

Numbers

Formulas

Aggregations

Comparisons

Trends

Scores

State

Evidence
```

## Visualization

Responsible for:

```text
Charts

Cards

Progress

History

User-readable information
```

## AI Coach

Responsible for:

```text
Explanation

Personalization

Meal recommendation

Exercise recommendation

Recovery recommendation

Next best action
```

---

# 86. Final Principle

The Analysis feature is the numerical truth layer of AIVO.

```text
Analysis
=
Facts
+
Calculations
+
Trends
+
State
+
Evidence
```

AI Coach is the reasoning/personalization layer.

```text
AI Coach
=
Explanation
+
Personalization
+
Recommendation
```

The complete flow:

```text
USER DATA
   ↓
CALCULATE
   ↓
ANALYZE
   ↓
TREND
   ↓
STATE
   ↓
VISUALIZE
   ↓
INSIGHT
   ↓
AI COACH
   ↓
RECOMMENDATION
   ↓
USER ACTION
```

This allows AIVO to understand:

```text
Where is the user now?

How did they get here?

Are they progressing?

Which metrics are improving?

Which metrics need attention?

Which muscle groups need recovery?

Is nutrition matching training?

What exercise should come next?

What meal should come next?
```

without asking an LLM to invent or calculate the underlying data.

---

[AIVO — Analysis & Insights Feature Design](README.md) · Part 8 of 11 · [← Previous](07-insights-vs-recommendations.md) · [Next →](09-visualization-technology-stack.md)
