> [AIVO UI/UX Specification](README.md) · Part 2 of 3 · [← Previous](01-purpose-and-priority.md) · [Next →](03-the-verification-of-a-change.md)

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

[AIVO UI/UX Specification](README.md) · Part 2 of 3 · [← Previous](01-purpose-and-priority.md) · [Next →](03-the-verification-of-a-change.md)
