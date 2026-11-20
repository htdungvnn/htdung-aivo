# AIVO UI/UX Specification

> **Better Every Day.**
>
> Status: Implemented (0 open gaps, section 18)
> Scope: Web (`apps/web`) + Mobile (`apps/mobile`)
> Implementation notes: [`docs/features/ui-ux-implementation.md`](./ui-ux-implementation.md)

This document is the **source of truth for the user interface and the
experience** of AIVO. It describes the design system, the interaction rules,
the state model, the accessibility contract and the responsive behavior of both
clients.

---

# 1. Purpose And Priority

This document covers three things:

1. the **design system**: the tokens, the typography, the spacing, the motion;
2. the **experience rules**: the states, the feedback, the flows, the
   platform responsibility of Web and Mobile;
3. the **quality gate**: what a screen must satisfy before it ships.

It does **not** define:

- the destinations and the routing — that is
  [`navigation.md`](./navigation.md);
- the colors and the logo of the brand — that is
  [`branding.md`](./branding.md);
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
[`branding.md`](./branding.md) and are enforced by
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
[`navigation.md`](./navigation.md) and is not repeated here. This section only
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

# 7. States

Every screen has to define these states. A screen without them is not
finished.

## 7.1 Loading

The rule is **progressive**: a region loads on its own, and the rest of the
screen stays usable.

```text
✗  A full-page spinner for one card
✓  A skeleton or a label inside the region that is loading
✓  The already loaded data stays on screen while the next region loads
```

The Mobile dashboard keeps the previous period visible while the next period
loads, and shows a compact notice with a retry when the refresh fails. The
Web dashboard does the same: the previous period stays on the screen and the
failure becomes a notice, never a takeover.

For an AI operation, the status is meaningful, never a generic spinner:

```text
Analyzing your meal...
✓ Detecting foods
✓ Estimating portions
● Calculating nutrition
```

## 7.2 Empty

An empty state is an invitation to act. It answers three questions:

```text
WHAT is missing
WHY it matters
WHAT the user can do next
```

```text
✗  "No data"

✓  "There is no data to show yet.
    Log your weight, your meals and your sessions."
```

A missing measurement is rendered as **missing** (`dashboard.missing`), never
as `0`. A zero and a missing value mean different things, and the interface
must not confuse them.

## 7.3 Error

An error message states what happened, why it is known, what happened to the
data and what the user can do next.

```text
✗  "Something went wrong."
✓  "Could not load your dashboard"
    + a retry button
```

Rules:

- the API never returns a sentence; it returns a **code**, and the client
  maps the code to a localized message (`authErrorMessage`, the
  `*Key` helpers of `@aivo/i18n`);
- an internal error is never shown verbatim: the message of a `catch` block
  is the text of the runtime, not a sentence of the product. The screen shows
  the **localized** copy of the failure, and the raw message never reaches
  the user;
- a failure that changes nothing is silent — the missions widget never shows
  a banner for a click that failed, because the mission keeps its state and
  the user can retry.

## 7.4 Disabled

A disabled control states **why** it is disabled and how to enable it.

```text
✗  A grayed button with no explanation

✓  "Generate my plan" disabled while the answers are incomplete,
   with the missing answer marked in the form
```

## 7.5 Success

A meaningful action confirms itself **and explains its impact**.

```text
✗  "Success"

✓  "Meal saved
    +620 kcal
    +42 g protein
    Daily calories updated: 1,720 / 2,100 kcal"
```

## 7.6 Offline And Network Failure

Every data region distinguishes "no data" from "could not load". The offline
case has its own copy, because "try again" is useless without a connection.

---

# 8. Feedback And Interaction

## 8.1 The Immediate Feedback Of A Tap

The feedback of a tap arrives within 100 ms. A press always changes the
appearance of the control, on both platforms.

## 8.2 Motion

Motion explains a change. It never decorates.

| Kind | Duration |
| --- | --- |
| Hover | 100 – 150 ms |
| Interaction | 150 – 200 ms |
| Panel transition | 200 – 300 ms |
| Complex transition | ≤ 400 ms |

```text
✓  A progress bar that animates to its new width
✓  A mission that becomes a checkmark
✓  A sheet that slides up
✓  The reveal of a landing section on scroll
✗  A constant glow
✗  A constant float
✗  A fade-and-slide on every card of a list
```

The landing page uses a **single orchestrated entrance**: the hero rises once,
and the sections reveal themselves as they enter the viewport. The reveal
component (`reveal.tsx`) keeps the content in the document for the crawlers
and the screen readers, and the hidden state only exists when the browser
reports that motion is welcome.

`prefers-reduced-motion: reduce` is respected by every animation of the Web
and by the entrance of the Mobile app.

## 8.3 Copy

The copy is written in **Vietnamese first** and is not translated into it.
It is plain, specific and calm.

```text
✗  "Your calorie intake has been suboptimal relative to your targets"
✓  "Bạn đúng calo trên 62% ngày có ghi nhận."
```

Rules:

- one action at a time — a screen offers one clear next step;
- a recommendation is followed by a one-line reason;
- AIVO never invents a measurement and never presents a guess as a fact;
- a recovery day is a successful day;
- the vocabulary of `branding.md` §7.3 is mandatory.

A label keeps the same name through the whole flow: a button that says
"Lưu" produces "Đã lưu", not "Thành công".

## 8.4 Localization As An Interface Rule

The locale is a **layout** concern, not a translation concern. The Vietnamese
copy is longer, so:

- a text block that fits in English may need two lines in Vietnamese;
- a button label grows, so the button never has a fixed width that clips it;
- a table has fewer columns on a narrow screen, not a smaller font;
- every string comes from `@aivo/i18n`, so a missing translation is a **type
  error**, never an `undefined` on the screen.

---

# 9. Accessibility

The target is **WCAG 2.2 AA**.

## 9.1 The Contract

| Requirement | Where it is satisfied |
| --- | --- |
| Every text/background pair reaches AA | `packages/theme/src/index.test.ts` |
| The focus ring is visible on every interactive element | `:focus-visible` in `globals.css` |
| A state is never expressed by color alone | `aria-pressed`, `aria-current`, `accessibilityState`, icons and labels |
| Every control has an accessible name | `aria-label`, `a11y.*` dictionary |
| The navigation is reachable by keyboard | semantic `nav`, `main`, `section` |
| A chart has a textual alternative | `role="img"` + `aria-label`, `accessibilityRole="image"` |
| The touch target is ≥ 44 × 44 pt | 48 dp in the app, 56 dp in the coach |
| `prefers-reduced-motion` is respected | `globals.css`, the entrance of the app |
| A missing value is announced as missing | `dashboard.missing`, not `0` |
| The reading order follows the visual order | no `tabindex` above 0 |

## 9.2 The Skip Link

Both clients provide a link that skips the navigation to the content. It is
invisible until it receives the focus.

## 9.3 The Accessible Name Of An Icon Button

An icon button carries an `aria-label` from the `a11y` dictionary. The
dictionary is never shown on screen; it is the phrase a screen reader
announces.

## 9.4 The Language Of The Document

`<html lang>` follows the active locale (`vi-VN` / `en-US`), so a screen
reader uses the right voice.

---

# 10. Responsive Behavior

| Viewport | Web | Mobile |
| --- | --- | --- |
| < 768 px | bottom navigation, single column | phone |
| 768 – 1024 px | icon rail, one or two columns | tablet |
| > 1024 px | sidebar, two to four columns | — |
| > 1440 px | the content column stays capped, the page does not stretch | — |

Rules:

- a grid collapses by **removing a column**, never by shrinking the font
  below 14 px;
- a horizontal scroll never appears on a phone;
- a fixed element (the sticky navbar, the bottom bar) never covers the last
  row of the content — the safe-area inset and the tab inset are added to the
  padding of the scroll view;
- a chart keeps a minimum height and scrolls its own axis rather than
  squashing.

---

# 11. The Design Tokens Of The Product Surfaces

## 11.1 Web

```text
--aivo-canvas / --color-canvas
--aivo-surface / --color-surface
--aivo-surface-alt / --color-surface-alt
--aivo-brand / --color-brand
--aivo-on-brand / --color-on-brand
--aivo-brand-surface / --color-brand-surface
--aivo-brand-hover / --color-brand-hover
--aivo-brand-deep / --color-brand-deep
--aivo-accent / --color-accent
--aivo-accent-hover / --color-accent-hover
--aivo-accent-soft / --color-accent-soft
--aivo-accent-soft-ink / --color-accent-soft-ink
--aivo-accent-ink / --color-accent-ink
--aivo-mark / --color-mark
--aivo-series / --color-series
--aivo-ink / --color-ink
--aivo-muted / --color-muted
--aivo-line / --color-line
--aivo-mist / --color-mist
--aivo-lavender / --color-lavender
--aivo-danger / --color-danger
--aivo-on-brand-surface / --color-on-brand-surface
```

Plus the layout tokens:

```text
--font-sans
--radius-card      1.5rem
--radius-panel     1.75rem
--shadow-lift
--shadow-panel
--ease-out-soft
```

Because the Tailwind tokens point at a CSS variable, a utility such as
`text-brand` follows the theme. **No component needs a `dark:` branch.**

## 11.2 Mobile

```text
Colors.light / Colors.dark      built from @aivo/theme
Spacing                         half 2 · one 4 · two 8 · three 16 · four 24 · five 32 · six 64
BottomTabInset                  50 (iOS) · 80 (Android)
MaxContentWidth                 800
```

Per feature:

```text
*Spacing   xs 4 · sm 8 · md 12 · lg 16 · xl 24 · xxl 32
*Radius    sm 12 · md 16 · lg 24 · pill 999
MIN_TOUCH_TARGET   48   (56 in the coach)
```

The per-feature tables are built from the shared palette through
`paletteFor(mode)`, so a screen follows the theme without a hardcoded color.

---

# 12. The Health And Trust Contract

Health data is sensitive. The interface treats it that way.

## 12.1 The Origin Of A Number

Every number carries its origin. The interface never merges a measured value
with an estimate:

```text
Measured          the user entered it, or a device recorded it
Estimated         the AI inferred it
Coach score       a coaching score, never a health measurement
```

The AIVO score says so in its hint. An estimated calorie carries the word
"estimate" next to the number.

## 12.2 The Uncertainty

AI output is an interpretation. The interface presents it as one:

```text
✗  "You have condition X"

✓  "Your sleep has been 38 minutes below your 14-day baseline,
    which overlaps with a lower recovery."
```

## 12.3 The Health Safety Path

The safety path is never paywalled and never hidden behind a tooltip, a
hover or an animation. It is the first thing a screen shows when it matters.

## 12.4 The Privacy Surface

The privacy controls are understandable without reading the legal document:

```text
AI Data Usage
Allow AIVO to analyze your health, nutrition and workout history
to create personalized recommendations.        [ON]
```

## 12.5 The Subscription Surface

The subscription states, without ambiguity:

- the price and the currency;
- the renewal date;
- the quota of every metered feature;
- the cancellation and its effect.

There is no dark pattern: the cancel button is a button, not a link hidden
under three clicks.

---

# 13. The Screens And Their States

Every screen of the product is listed with its states, so the coverage is
auditable. `✓` means the state exists in the implementation today.

| Screen | Loading | Empty | Error | Disabled | Success |
| --- | --- | --- | --- | --- | --- |
| Landing | ✓ | ✓ | ✓ | ✓ | — |
| Login | ✓ | — | ✓ | ✓ | — |
| Verify OTP | ✓ | — | ✓ | ✓ | ✓ |
| Onboarding | ✓ | ✓ | ✓ | ✓ | ✓ |
| Dashboard | ✓ | ✓ | ✓ | ✓ | — |
| Missions | ✓ | ✓ | ✓ | ✓ | ✓ |
| Schedule | ✓ | ✓ | ✓ | ✓ | — |
| Nutrition | ✓ | ✓ | ✓ | ✓ | ✓ |
| Coach | ✓ | ✓ | ✓ | ✓ | — |
| Analysis | ✓ | ✓ | ✓ | — | — |
| Weekly report | ✓ | ✓ | ✓ | — | — |
| Subscription | ✓ | ✓ | ✓ | ✓ | ✓ |
| Profile / Settings | ✓ | ✓ | ✓ | ✓ | ✓ |

The verification table is part of the review of a screen: a row that stays
empty is an open gap.

---

# 14. The Landing Page Contract

| Element | Rule |
| --- | --- |
| The hero | The headline is the promise in three lines; the preview beside it shows three real cards |
| The CTA | One primary action (`brandSurface`), one secondary action (outlined) |
| The eyebrow | A dot plus a short label, never tracked-out capitals |
| The section heading | Always `<h2>`; the hero owns the single `<h1>` |
| The section lead | Max 46 characters per line, `text-muted` |
| The navy band | `brandDeep` with white text at 60 – 90 % and the `accentSoft` label |
| The reveal | One orchestrated entrance; the content stays in the document |
| The footer | The mark plus the wordmark, the legal links and the locale |

---

# 15. The Verification Of A Change

Before a UI change ships:

```bash
pnpm lint
pnpm check-types
pnpm test
pnpm build
```

Plus, for a visual change:

```text
[ ] The change is compared with the reference, not only described
[ ] The dark theme and the light theme both keep the contrast
[ ] The viewports 375, 390, 430, 768, 1280, 1440 and 1920 were inspected
[ ] No horizontal overflow
[ ] No clipped text, no clipped icon
[ ] Every new state has a loading, an empty, an error and a disabled variant
[ ] The focus ring is visible on every new interactive element
[ ] The screen reader name of every new control is set
[ ] The Vietnamese copy was read, not only the English copy
[ ] The screen reader order follows the visual order
[ ] The motion respects prefers-reduced-motion
```

For the Web, use **Playwright** for the flow and **Chrome DevTools** for the
console, the network and the layout. For Mobile, use the device and the
simulator; a native screen is never verified in a browser.

---

# 16. The Quality Gate

A screen is not finished because it looks attractive. It is finished when:

```text
✓  The purpose of the screen is understandable in one glance
✓  The primary action is obvious
✓  The visual hierarchy is clear
✓  The identity of AIVO is preserved
✓  The dark theme and the light theme both stay readable
✓  The accent marks exactly one action
✓  Mobile is interaction-first, Web is information-first
✓  A chart explains what it shows
✓  The loading state exists
✓  The empty state exists and invites an action
✓  The error state offers a way out
✓  The disabled state explains itself
✓  The responsive behavior works
✓  The accessibility requirements are met
✓  The states are complete
✓  No dead end exists
```

---

# 17. The Rules For A New Screen

```text
1. Read branding.md          (the visual identity)
2. Read navigation.md        (the destination and the route)
3. Read the feature spec     (the behavior)
4. Read ui-ux.md             (this document)
5. Inspect the sibling screens of the same destination
6. Reuse the pattern that already exists before creating a new one
7. Define the states before writing the happy path
8. Write the copy in Vietnamese first
9. Implement
10. Verify with the checks of section 15
```

---

# 18. The Closed Gaps

The audit of the shipped product found seventeen gaps. All of them are closed.
The table is kept so the specification and the implementation stay honest, and
so a future gap never hides behind a closed one.

| # | Gap | Impact | Owner | Closed by |
| --- | --- | --- | --- | --- |
| **U-01** | The shared primitives of `packages/ui` are unused; the product repeats the panel, the metric tile, the button, the empty state and the error state in both clients | High — every new screen repeats the code | Web + Mobile | `b10fd0f` |
| **U-02** | The Mobile app hardcodes Vietnamese strings in the coach (`coach-home-screen.tsx`, `exercise-picker-screen.tsx`, `session-summary-screen.tsx`, `workout-session-screen.tsx`) and on the home screen | High — the English locale is broken on those screens | Mobile | `576968b` |
| **U-03** | The Mobile home screen renders the sign-out and the navigation shortcuts as a stack of buttons under the dashboard | High — the primary action of the screen is buried | Mobile | `9443bdb` |
| **U-04** | The theme and the language have no reachable screen on Mobile; `SettingsScreen` is not mounted and `/profile/appearance` and `/profile/language` are placeholders | High — the preference exists but cannot be changed | Mobile | `9443bdb` |
| **U-05** | Every screen of the signed-in Web area renders a `<main>` inside the `<main id="main">` of the shell — the dashboard, the analysis, the coach, the nutrition, the schedule, the report and the subscription | Medium — invalid landmark structure, a screen reader announces two main regions | Web | `10a6564` |
| **U-06** | The dashboard and the weekly report format the numbers with a template literal or with `toLocaleString()` without a locale, instead of `formatNumber` of `@aivo/i18n`; the weight uses `toFixed(1)`, which always uses the dot | Medium — the separator ignores the active locale | Web | `ad7c3c4` |
| **U-07** | The date axis of the charts uses `DD/MM` in both locales | Medium — an English reader reads `12/03` ambiguously | Web + Mobile | `5f6aeaa` |
| **U-08** | The radius of the Web surfaces is inconsistent: `rounded-md`, `rounded-xl`, `rounded-2xl`, `rounded-[1.75rem]` and `rounded-[var(--radius-card)]` coexist | Medium — the surfaces do not read as one system | Web | `b9c054d` |
| **U-09** | The landing page uses the forbidden lime `#B7F34A` in the radial washes of the hero and of the personalization section | Medium — it contradicts `branding.md` §4.5 | Web | `10a6564` |
| **U-10** | The Mobile app does not load Plus Jakarta Sans | Medium — the two clients do not share a typeface | Mobile | `b5f4aaa` |
| **U-11** | The spacing and the radius scales are duplicated in six feature theme files of the Mobile app | Low — a change has to be applied six times | Mobile | `a32010c` |
| **U-12** | The Mobile tab bar uses PNG icons while the Web uses Lucide, and the Coach icon is a PNG mark | Low — the two clients draw the navigation differently | Mobile | `d8df950` |
| **U-13** | The theme and the language controls sit in the header of the signed-in Home screen, which breaks the rhythm of the other destinations | Low — the settings are in the wrong place | Web | `50ed1c2` |
| **U-14** | The `packages/ui` package holds the primitives of the Turbo template (`Code`, a `Card` with a UTM link, a `Button` with an `alert`) | Low — dead code in a shared package | Web + Mobile | `b10fd0f` |
| **U-15** | The Web dashboard replaces the whole screen with a spinner on every period change, while the Mobile dashboard keeps the previous period visible | Medium — the two clients behave differently | Web | `90da489` |
| **U-16** | The Mobile home screen renders four stacked buttons (settings, coach, analysis, sign out) under the dashboard, and one of them carries a hardcoded Vietnamese label | High — the primary action of the screen is buried | Mobile | `9443bdb` |
| **U-17** | The Web screens show the **raw message of the failure** to the user, because every `catch` block stores `caught.message` and renders it. A network failure therefore shows "Failed to fetch" on the screen, in English, inside an otherwise Vietnamese interface | High — it leaks the internals of the client and it breaks the rule that the interface never shows a raw error | Web | `fb78708`, `a5122cc` |

### 18.0.1 The Gaps Of The Follow-Up Audit

A second pass over the running product — the Web client in a real browser and
the Mobile client on a physical iPhone — found three more gaps. The first pass
had read the source of the Web client but had never rendered the two states
the second pass rendered: the placeholder inside a destination that already
has a title, and the failure of a screen that already has a title.

| # | Gap | Impact | Owner |
| --- | --- | --- | --- |
| **U-18** | The placeholder of a route that is not built yet opens a `<h1>`. It is shown inside the Plan and the Profile, which carry their own `<h1>`, so those two screens carry two titles | Medium — a screen reader announces two titles and the structure of the page is lost | Web |
| **U-19** | Every Web screen that failed to load opens a second `<h1>` for the failure, next to the `<h1>` of the screen itself, and repeats the panel, the button and the spacing of its own | Medium — the same failure is drawn eight different ways, and two of them show the title twice | Web |
| **U-20** | The Mobile app shows the **raw message of the failure**, exactly as the Web client did before U-17. The nutrition diary, the food scan, the meal plan, the recommendations and the onboarding all read `caught.message` | High — a network error shows an English sentence with a host name inside a Vietnamese interface | Mobile |

A fourth defect was found in the console of the browser rather than on the
screen. The theme script of the document sets the class and the color scheme
of `<html>` before the first paint, so React reported a hydration mismatch on
every page of the product. The difference is the expected one — the script is
the authority of the theme — and the attribute `suppressHydrationWarning`
now says so.

### 18.0.2 The Gaps Of The Mobile Audit

The third pass looked only at the Mobile client, on the physical iPhone and
in the source of the app. The Web client had been audited twice; the Mobile
client had only been read. It found twelve gaps. Every one of them is
closed.

| # | Gap | Impact | Owner |
| --- | --- | --- | --- |
| **U-21** | Every layout of the signed-in area sets `headerShown: false` and no screen renders a back affordance of its own, so a user who opens the settings or the subscription from the profile has no way back except the tab bar or the edge swipe | High — a dead end on every sub-screen of a destination | Mobile |
| **U-22** | The home screen renders the title of the dashboard and the dashboard renders the very same title again, under a large animated mark | Medium — the user reads the same title twice before any number | Mobile |
| **U-23** | The Plan destination is an empty shell: it renders a title and a sentence while the six sections of the plan are implemented and reachable only through a deep link | High — the destination that answers "what should I do?" shows nothing | Mobile |
| **U-24** | The Mobile client has no shared button. The sign-in screen owns one (`AuthButton`) and every other screen builds its own `Pressable`, so a button of the schedule does not look like a button of the dashboard and neither matches the Web | High — the interaction of the app has no system | Mobile |
| **U-25** | The radius of a surface is chosen per screen: `ScheduleRadius.xl`, `CoachRadius.md`, `DashboardRadius.lg`, `FeatureRadius.xl` and a hand-written `borderRadius: 40` on the mark | Medium — the surfaces do not read as one system | Mobile |
| **U-26** | The type scale of the app is not the type scale of the product: it uses 48, 40, 34, 30, 28, 22, 20, 18, 17, 16, 15, 14, 13, 12, 11 and 10 px, and 41 of the usages are below the 14 px of the specification | Medium — the screen never names a role, so every screen picks its own size | Mobile |
| **U-27** | Six places hardcode a color: `#F08A8A` for the sign-out of the profile, `#FFFFFF` for the text of a button, `#000000` for the video of a summary | Medium — the sign-out keeps the dark-theme red in the light theme | Mobile |
| **U-28** | The accent marks more than one action: the coach home paints both the badge of the readiness and the button that starts the session with the accent | Medium — it breaks the accent rule of section 3.2 | Mobile |
| **U-29** | `ThemedText` carries the type scale of the Turbo template: a `title` at 48 px and a `subtitle` at 32 px. The home screen and the profile both open with a 48 px title | Medium — the display size of the Web on a phone | Mobile |
| **U-30** | The empty state has no action and the error state is a centered title: an empty screen is a dead end | Medium — it breaks the rule that no dead end exists | Mobile |
| **U-31** | The rows of the profile are bare `Pressable`s with a label and a `→` written as a text arrow: they read as a list of links and not as a settings list | Low — the destination that configures the app looks unfinished | Mobile |
| **U-32** | The numbers of the dashboard are formatted with a template literal, so a Vietnamese reader gets `1234` where the Web gives `1.234`. The gap U-06 was closed on the Web and left open on Mobile | Medium — the separator ignores the active locale | Mobile |

## 18.1 How The Gaps Were Found

The audit read the whole Web and Mobile source, and it verified the findings
in a real browser with Playwright against the local dev server, with the API
intercepted the way the end-to-end suite does it.

```text
Verified in the browser
    The landing page carries exactly one <h1> and a correct heading order
    The focus ring survives on the form fields (2 px, the brand color)
    The signed-in area renders two <main> landmarks
    The landing page uses the lime in two radial washes
    The surfaces of the signed-in area use five different radii
    A failed request shows "Failed to fetch" on the screen
    No horizontal overflow at 390 px
```

## 18.2 The Order Of The Work

```text
1. U-17  the raw error leaks — it is visible on every failed screen
2. U-02  the hardcoded Vietnamese breaks the English locale
3. U-04  the preferences have no screen on Mobile
4. U-03  the home screen buries its actions
5. U-01  the shared primitives, which remove the repetition everywhere
6. The rest, by impact
```

U-01 is deliberately last in the first group: the primitives are worth
extracting **after** the screens they serve have settled, otherwise the
primitive encodes the current duplication.

The follow-up audit of section 18.0.1 ran in the same order of principle:
the failures that reach the screen first (U-20), then the structure of the
titles (U-18 and U-19), then the console.

The Mobile audit of section 18.0.2 ran in the same order of principle: the
dead end of the navigation first (U-21), then the screens that show nothing
(U-23) and the screens that show the same thing twice (U-22), then the
system of the interface (U-24 to U-29), then the details (U-30 to U-32).

The plan of the whole run lives in
[`docs/plans/2026-11-15-ui-ux-gap-fixes.md`](../plans/2026-11-15-ui-ux-gap-fixes.md),
the plan of the Mobile run lives in
[`docs/plans/2026-11-15-mobile-ui-ux-optimization.md`](../plans/2026-11-15-mobile-ui-ux-optimization.md),
and the record of the changes lives in
[`ui-ux-implementation.md`](./ui-ux-implementation.md).

---

# 19. Related Documents

| Document | Covers |
| --- | --- |
| [`branding.md`](./branding.md) | The visual identity: the colors, the logo, the voice |
| [`navigation.md`](./navigation.md) | The destinations, the routes, the deep links |
| [`dark-mode-localization.md`](./dark-mode-localization.md) | The theme and the two locales |
| [`dashboard.md`](./dashboard.md) | The main product surface |
| [`onboarding.md`](./onboarding.md) | The first-run flow |
| [`auth.md`](./auth.md) | The authentication screens |
| [`landing-page.md`](./landing-page.md) | The marketing surface |
| [`daily-missions-streak.md`](./daily-missions-streak.md) | The missions and the streak visuals |
| [`coach-ai.md`](./coach-ai.md) | The coach and the live session |
| [`nutrition.md`](./nutrition.md) | The nutrition surfaces |
| [`analysis.md`](./analysis.md) | The analysis surfaces |
| [`weekly-report.md`](./weekly-report.md) | The report surfaces |
| [`subscription.md`](./subscription.md) | The subscription surfaces |
