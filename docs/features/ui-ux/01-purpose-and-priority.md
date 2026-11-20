> [AIVO UI/UX Specification](README.md) · Part 1 of 3 · [Next →](02-states.md)

# 1. Purpose And Priority

This document covers three things:

1. the **design system**: the tokens, the typography, the spacing, the motion;
2. the **experience rules**: the states, the feedback, the flows, the
   platform responsibility of Web and Mobile;
3. the **quality gate**: what a screen must satisfy before it ships.

It does **not** define:

- the destinations and the routing — that is
  [`navigation.md`](../navigation/README.md);
- the colors and the logo of the brand — that is
  [`branding.md`](../branding/README.md);
- the behavior of a feature — that is the specification of the feature.

Priority when requirements conflict:

```text
User safety
    ↓
Accessibility
    ↓
User goal
    ↓
Information clarity
    ↓
Interaction speed
    ↓
Cross-feature consistency
    ↓
Responsive behavior
    ↓
Visual hierarchy
    ↓
Brand identity
    ↓
Decoration / motion
```

A screen that is beautiful but unreadable, unreachable or untrustworthy fails
this document.

---

# 2. Experience Vision

AIVO is a **calm health coach**, not a dashboard of numbers and not a chat
window. The interface answers, in this order:

1. What matters today?
2. What should I do?
3. Why should I do it?
4. Am I getting better?

The product loop is the spine of the whole experience:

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

### 2.1 The Two Clients, Two Responsibilities

Mobile is **not** a smaller Web. The two clients carry different weights.

| | Web | Mobile |
| --- | --- | --- |
| Question | "How am I doing?" | "What should I do now?" |
| Verb | KNOW · ANALYZE · MANAGE | DO · INTERACT · COACH |
| Surfaces | Dashboard, analysis, reports, subscription, privacy, settings | Capture, session, coach, missions, streak, quick progress |
| Density | Wide, multi-column, information-first | Single column, one action per screen |
| Input | Mouse and keyboard, generous targets | Touch, one-handed reach, camera and motion |

A feature may exist on both platforms. Its **interaction priority** still
follows the table above. A chart that belongs on Web does not shrink onto a
phone screen; it becomes a summary with a link to the detail.

### 2.2 What The Interface Must Never Do

```text
✗  Present a missing measurement as a zero
✗  Express a state through color alone
✗  Show a number the deterministic engine did not compute
✗  Present an estimate as a confirmed medical fact
✗  Shame a user for a missed day
✗  Block the whole application while one region loads
✗  Expose a raw API error message to the user
✗  Ask the user for the same requirement twice
```

---

# 3. The Design System

## 3.1 Where The Tokens Live

| Layer | Location | Consumed by |
| --- | --- | --- |
| Palette | `packages/theme/src/colors.ts` | both clients |
| Theme mode | `packages/theme/src/index.ts` | both clients |
| CSS variables | `apps/web/app/globals.css` | Web |
| Token tables | `apps/mobile/src/constants/theme.ts` | Mobile |
| Feature tokens | `apps/mobile/src/features/*/theme.ts` | Mobile |

The palette has **roles**, not just names. `brand` is the readable green used
for text, borders, icons and the focus ring. `brandSurface` is the solid
background of the primary button. `brandDeep` is the navy band and the dark
cards. `accent` is the loud block reserved for the single most important
action of a screen. The full role table and the contrast table live in
[`branding.md`](../branding/README.md) and are enforced by
`packages/theme/src/index.test.ts`.

A component **reads a token and never a hex**. A change of a token value
lands in three files in the same change:

1. `packages/theme/src/colors.ts`;
2. the `--aivo-*` variables and the `@theme` mapping of
   `apps/web/app/globals.css`;
3. the `Colors` table of `apps/mobile/src/constants/theme.ts`.

### 3.2 The Accent Rule

The accent marks **exactly one action per screen**. It is never a large
background, never a whole card, and never two actions at the same time.

```text
✓  The primary CTA of a screen
✓  The chat bubble of the coach
✓  The loudest element of a landing section
✗  Two accent buttons on the same screen
✗  An accent card background
✗  An accent gradient inside a control
```

`branding.md` forbids a gradient inside a control. A gradient is only a
background wash behind a large surface.

### 3.3 Typography

**Plus Jakarta Sans** is the only typeface of AIVO.

| Role | Web | Mobile | Line height |
| --- | --- | --- | --- |
| Display | 56 – 72 px | 34 – 40 px | 1.05 |
| Title | 36 – 44 px | 28 – 32 px | 1.15 |
| Heading | 24 – 30 px | 22 – 26 px | 1.25 |
| Subheading | 18 – 20 px | 18 px | 1.35 |
| Body | 16 px | 16 px | 1.55 |
| Small | 14 px | 14 px | 1.45 |
| Caption | 12 px | 12 px | 1.40 |
| Metric | 28 – 36 px | 26 – 32 px | 1.10 |

Rules:

- sentence case for the interface copy;
- ALL CAPS only for a short eyebrow label;
- body text is never below 14 px;
- a column of numbers uses tabular figures;
- a metric aligns on its decimal separator.

Vietnamese is longer than English. The line height of every Vietnamese block
stays at or above the table, and the target line length is **45 – 75
characters**.

The Vietnamese subset of the font is mandatory. The Web preloads
`PlusJakartaSans-vietnamese.woff2` and `PlusJakartaSans-latin.woff2`.

The Mobile app loads the same family from its own assets folder, as a
variable font that carries the whole range from 200 to 800. Every text and
every field of the app renders through `AivoText` and `AivoInput`, so the
typeface of the product is applied in one place. A screen never names a
typeface of its own.

### 3.4 Spacing

One scale, one meaning:

```text
4  8  12  16  20  24  32  40  48  64
```

| Token | Web | Mobile |
| --- | --- | --- |
| Section gap | 32 px | 16 – 24 px |
| Card padding | 32 px | 16 – 24 px |
| Control gap | 12 – 16 px | 8 – 12 px |

On Mobile the scale lives in `apps/mobile/src/constants/feature-scale.ts`, as
the `FeatureSpacing` and the `FeatureRadius` tables. Every feature re-exports
them under its own name — `CoachSpacing`, `DashboardRadius` — so a screen
keeps reading the familiar name while there is only one table to change.

### 3.5 Radius

```text
12 px   a control, an input, a chip
16 px   a small card, a metric tile
24 px   a panel, a section
32 px   a hero surface
999 px  a pill, a circular button
```

The Web exposes `1.5rem` and `1.75rem` as `--radius-card` and
`--radius-panel`, and a panel is the outer surface while a card sits inside
it. The Mobile exposes the same scale per feature.

### 3.6 Elevation

```text
--shadow-lift    a card that sits on the canvas
--shadow-panel   a hero surface, a modal
```

Elevation is used to separate a surface from the canvas, never to decorate a
flat card.

### 3.7 Surfaces And Layers

```text
canvas          the page background
surface         a card or a panel on the canvas
surfaceAlt      an inset, a row, a secondary block
mist            a tinted panel, a metric tile
lavender        a secondary tinted panel
brandDeep       the full-bleed navy band, a dark card
line            a hairline border
```

### 3.8 Icons

The Mobile app uses **Ionicons** (`@expo/vector-icons`). The Web uses
**Lucide** for the navigation and the quick actions, and inline SVG for the
brand mark.

Rules:

- an icon is always paired with a label, unless the meaning is universal (a
  back arrow, a close button);
- an icon is `aria-hidden` whenever a text label is present;
- an icon inherits the color of its text;
- a filled icon marks the **selected** state of a navigation item, an outlined
  icon the unselected one;
- the icon is never the only indication of a state.

The **Coach** destination uses the AIVO mark instead of a generic robot
glyph, on both clients. The mark is drawn inline on the Web and loaded from
`@/assets/images/` on Mobile.

---

# 4. Layout

## 4.1 The Web Shell

The signed-in area is wrapped by `AppShell`
(`apps/web/src/features/navigation/app-shell.tsx`). The surface follows the
width of the viewport:

```text
< 768 px       bottom bar
768 – 1024 px  rail (icon only, 80 px)
> 1024 px      sidebar (256 px)
```

The breakpoints live in `packages/navigation/src/destinations.ts`
(`BOTTOM_NAVIGATION_MAX_WIDTH`, `RAIL_NAVIGATION_MAX_WIDTH`) and are shared
with the Mobile client, so the information architecture stays equivalent on
both platforms.

```text
┌────────────┬──────────────────────────────────────┐
│  AIVO      │                                      │
│            │                                      │
│  ● Home    │            CONTENT                   │
│  ◉ Plan    │                                      │
│  ✦ Coach   │                                      │
│  ↗ Progress│                                      │
│            │                                      │
│  ──────    │                                      │
│  ○ Profile │                                      │
│            │                                      │
│  ＋        │                                      │
└────────────┴──────────────────────────────────────┘
```

The shell provides:

- a **skip link** to the content, visible on focus;
- the **primary navigation** with `aria-current="page"` on the active
  destination;
- the **quick actions**, collapsed behind a `＋` button on the sidebar;
- a `screen_viewed` event per route change.

The content column is capped at `max-w-4xl` (56 rem) on the dashboard and on
the reports, so a wide screen never stretches a reading column to an
unreadable length. The landing page uses a wider `max-w-[1240px]` container,
because its sections are multi-column.

### 4.2 The Mobile Shell

The signed-in area is an Expo Router `NativeTabs` layout
(`apps/mobile/src/app/(tabs)/_layout.tsx`). The five destinations keep a
navigation stack each, so a destination survives a switch to another one.

The tab bar can be hidden by a screen that fills the screen — the live coach
session does it, because on iOS 26 the bar floats over the content.

The content of a screen is padded with the safe-area insets:

```text
paddingTop    insets.top + Spacing.four
paddingBottom insets.bottom + BottomTabInset + Spacing.three
```

`BottomTabInset` is 50 on iOS and 80 on Android, because the native tab bar
of each platform has a different height.

### 4.3 The Landing Page

The landing page is the only full-bleed surface of the product. It runs in
one order:

```text
Navbar
    ↓
Hero          the promise + the product preview
    ↓
ValueStrip    the four promises
    ↓
HowItWorks    the three steps
    ↓
AiCoachSection        (navy band)
    ↓
NutritionTrainingSection
    ↓
ProgressSection
    ↓
PersonalizationSection
    ↓
VietnamFirstSection
    ↓
FinalCta
    ↓
Footer
```

The hero headline is the promise of the product in three lines, and the
product preview beside it shows three real cards — the daily plan, the coach
card and the progress card — so the promise is backed by a working surface.
The preview is **real text**, not a screenshot, so it stays readable by a
screen reader and legible when the network fails.

The navbar is sticky and gains a blurred background after 12 px of scroll.
On a phone it collapses into a disclosure panel that closes on `Escape` and
returns the focus to the toggle.

The anchors of the navbar (`#features`, `#how-it-works`, `#ai-coach`,
`#progress`) point at the real `id` of the sections.

---

# 5. Navigation

The information architecture is defined by
[`navigation.md`](../navigation/README.md) and is not repeated here. This section only
records the interface rules of the navigation.

| Rule | Where it applies |
| --- | --- |
| The active destination is marked by `aria-current`, by the brand color and by a stronger icon stroke — never by color alone | `primary-navigation.tsx` |
| A screen keeps its nested state when the user switches destination and comes back | `NativeTabs` on Mobile |
| The quick actions give access to a daily task without creating a destination | `app-shell.tsx`, `packages/navigation/src/quick-actions.ts` |
| A deep link opens the most relevant destination, never Home | `navigation.md` §15 |
| A route that is not built yet answers with a placeholder that explains itself, never with a blank screen | `navigation-placeholder.tsx` |
| An old path answers with a permanent redirect | `apps/web/app/app/page.tsx`, `apps/web/app/nutrition/page.tsx`, `apps/web/app/analysis/page.tsx` |

The sign-in flow remembers the destination the user was on and returns them
there after the authentication (`use-return-path.ts`). The same mechanism
serves the deep links of the weekly report and of the notifications.

---

# 6. Components

## 6.1 The Shared Primitives

`packages/ui` holds the shared primitives of the Web client: `Button`,
`Card`, `Panel`, `EmptyState` and `ErrorState`. They render DOM elements, so
the Mobile client cannot import them: it keeps its own equivalents under
`apps/mobile/src/components/` (`panel.tsx`, `empty-state.tsx`,
`error-state.tsx`). The duplication is deliberate — a package that renders
DOM elements cannot render React Native elements — and it is the reason the
two clients never drift apart in their *behavior* while they do in their
*implementation*.

The rule that decides where a primitive belongs:

```text
A primitive moves into a shared package when
    the behavior is repeated
AND the visual rules are identical
AND the accessibility contract is identical
AND it holds no feature business logic
```

A component that only *looks* similar to another one stays local.

## 6.2 The Repeated Patterns

The patterns that repeat across both clients, and where each one lives now:

| Pattern | Web | Mobile | Candidate |
| --- | --- | --- | --- |
| Panel / section card | `Panel` of `@aivo/ui` | `Panel` of `apps/mobile/src/components/` | `Panel` |
| Metric tile | `MetricTile` of the dashboard screen | `Metric` of the dashboard screen | `MetricTile` |
| Eyebrow label | the title of a `Panel` | the title of a `Panel` | `Eyebrow` |
| Primary CTA | `Button` of `@aivo/ui` | `AuthButton` `primary` | `Button` |
| Secondary CTA | `Button` of `@aivo/ui` | `AuthButton` `secondary` | `Button` |
| Progress bar | `AivoProgressChart` | the progress track of the dashboard | `ProgressBar` |
| Segmented control | the period selector of the dashboard | `PeriodButton` | `SegmentedControl` |
| Empty state | `EmptyState` of `@aivo/ui` | `EmptyState` of `apps/mobile/src/components/` | `EmptyState` |
| Error state | `ErrorState` of `@aivo/ui` | `ErrorState` of `apps/mobile/src/components/` | `ErrorState` |
| Loading state | `<p className="text-sm text-muted">` | `ActivityIndicator` + label | `LoadingState` |

The last three candidates are still open. They are listed so the next screen
does not invent its own.

## 6.3 The Widgets

The **missions widget** is the reference implementation of a widget:

- it leads with the **streak** and the **progress of the day**, because that
  is what the user opens the app for;
- the progress is a **row of segments, one per mission**, so the user counts
  the remaining missions instead of reading a percentage;
- a completed mission carries `✓` and a strike-through, a pending one carries
  `○`;
- every number comes from the server; the widget never awards XP and never
  decides that a mission is complete.

The **AIVO score** is a coaching score, never a health measurement. The label
says so (`dashboard.score.hint`).

## 6.4 The Charts

The charts are presentation only. They draw the series the server sent and
never calculate a value.

| Rule | Where |
| --- | --- |
| A day without a measurement is a **gap** in the line, never a zero | `connectNulls={false}` on Web, `null` slots on Mobile |
| The first series uses `brand`, the second uses `series` | both chart implementations |
| The target line is dashed and uses `series` | both chart implementations |
| The axis bounds cover the target, so the target is never clipped | `domainFor` on Mobile |
| The chart carries an accessible name | `role="img"` + `aria-label` on Web, `accessibilityRole="image"` on Mobile |
| The colors are read from the tokens, never hardcoded | `CHART_TOKENS` on Web, `paletteFor(mode)` on Mobile |

Web uses **Recharts** with the CSS variables of the theme. Mobile uses
**Victory Native** with the palette of the shared package and a pressed
tooltip.

## 6.5 The Coach Session

The live session is the most demanding surface of the product: it is read at
a glance, in a bright gym or in a dark room, while the user is moving.

Rules:

- the overlay draws the joints the coach measures, and a broken rule turns its
  joints to `danger` **before** the coach finishes its sentence;
- the targets of the session are larger than the rest of the app
  (`MIN_TOUCH_TARGET = 56` in the coach theme, 48 elsewhere);
- the corrections are short, actionable and non-blocking;
- the camera permission failure, the tracking failure and the offline session
  each have their own message, and the user can always keep training and
  record manually.

---

[AIVO UI/UX Specification](README.md) · Part 1 of 3 · [Next →](02-states.md)
