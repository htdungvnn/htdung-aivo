> [AIVO Navigation & Information Architecture](README.md) · Part 4 of 4 · [← Previous](03-feature-mapping.md)

# 21. Accessibility

Navigation MUST support:

- Keyboard navigation
- Screen readers
- Visible focus states
- Accessible labels
- Text scaling
- Reduced motion
- WCAG AA contrast where applicable

Recommended minimum mobile touch target:

```text
44 × 44 px
```

Do NOT identify navigation state using color alone.

Use:

```text
Icon
+
Label
+
Active state
```

---

# 22. Navigation Analytics

Recommended events:

```text
navigation_tab_opened
screen_viewed
quick_action_opened
quick_action_selected
deep_link_opened
navigation_back
coach_opened_from_context
```

Example:

```json
{
  "event": "navigation_tab_opened",
  "tab": "progress",
  "source": "bottom_navigation"
}
```

Generic navigation analytics MUST NOT contain sensitive health values.

---

# 23. Rules for New Features

Before adding a new primary navigation destination:

```text
Does this feature represent
a completely new user intent?

          │
      ┌───┴───┐
      │       │
     YES      NO
      │       │
      ↓       ↓
 Evaluate   Place under
 new tab    existing tab
```

Examples:

```text
Sleep
Recovery
Hydration
Habits
Achievements
Weekly Reports
```

SHOULD NOT automatically become primary tabs.

---

# 24. Source of Truth

Navigation consumes requirements from:

```text
branding.md
auth.md
onboarding.md
dashboard.md
daily-missions-streak.md
nutrition.md
coach-ai.md
analysis.md
weekly-report.md
dark-mode-localization.md
```

Implementation-specific documents:

```text
analysis-implementation.md
dashboard-implementation.md
api-reference.md
```

do NOT independently define navigation.

When requirements conflict:

```text
Visual Identity
→ branding.md

Navigation / Routing
→ navigation.md

Feature Behavior
→ related feature .md

Technical API Contract
→ api-reference.md

Feature Implementation
→ *-implementation.md
```

---

# 25. Cursor Implementation Rules

Before implementing an AIVO screen:

```text
1. Read branding.md

2. Read navigation.md

3. Read the related feature specification

4. Determine:
   - Parent navigation destination
   - Route
   - Entry points
   - Exit points
   - Deep-link behavior
   - Authentication requirements

5. Implement screen

6. Verify:
   - Mobile navigation
   - Web navigation
   - Back behavior
   - Deep linking
   - Authentication redirect
   - Dark mode
   - Localization
   - Accessibility
```

A feature is NOT complete merely because its screen exists.

A completed feature MUST be reachable through the intended navigation flow.

---

# 26. Final AIVO Information Architecture

```text
                         AIVO
                          │
          ┌───────────────┼───────────────┐
          │               │               │
        PUBLIC        ONBOARDING          APP
                                          │
                  ┌────────┬────────┬──────┼─────────┬─────────┐
                  │        │        │      │         │
                HOME      PLAN    COACH  PROGRESS  PROFILE
                  │        │        │      │         │
                  ↓        ↓        ↓      ↓         ↓
                TODAY      DO     GUIDE  IMPROVE     ME
```

Mental model:

```text
HOME

"What matters today?"


PLAN

"What should I do?"


COACH

"What should I do and why?"


PROGRESS

"Am I getting better?"


PROFILE

"How is AIVO configured for me?"
```

---

# 27. Core Navigation Principle

AIVO SHOULD NOT become:

```text
Feature
   ↓
More Features
   ↓
More Navigation
   ↓
More Menus
   ↓
User Confusion
```

AIVO SHOULD remain:

```text
UNDERSTAND ME
      ↓
TELL ME WHAT MATTERS
      ↓
HELP ME ACT
      ↓
SHOW MY PROGRESS
      ↓
ADAPT TO ME
      ↓
BETTER EVERY DAY.
```

---

[AIVO Navigation & Information Architecture](README.md) · Part 4 of 4 · [← Previous](03-feature-mapping.md)
