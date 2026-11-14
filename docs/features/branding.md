# AIVO Brand Guidelines

> **Better Every Day.**

AIVO is an AI-powered fitness and wellness companion designed to help people
understand themselves, build better habits, and make sustainable progress
through small actions every day.

This document is the source of truth for the **visual identity** of AIVO:
the name, the mark, the colors, the typography, the voice and the rules that
keep the product consistent.

---

# 1. Overview

The brand identity covers:

- the brand name and how it is written;
- the logo and its correct usage;
- the color palette and the role of every color;
- the typography;
- the voice and the tone of the product copy;
- the naming of technical resources;
- where the brand assets live in the repository.

Priority when requirements conflict:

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

This document does NOT define:

- screen structure or routes;
- feature behavior;
- API contracts;
- layout or spacing rules of a specific screen.

---

# 2. Brand Identity

## 2.1 Brand Name

**AIVO**

Always write the brand name as:

```text
AIVO
```

Do not use:

- Aivo
- aivo
- AiVo
- AI-VO
- AI VO

Exception:

Technical identifiers may use lowercase forms.

Examples:

```text
aivo.app
api.aivo.app
aivo-mobile
aivo-web
```

## 2.2 Tagline

Primary tagline:

```text
Better Every Day.
```

It is used on:

- the marketing landing page;
- the splash screen and the store listing;
- the closing frame of a video or a social card.

The tagline always ends with a period. It is never rewritten, translated, or
paraphrased.

Secondary positioning line, used where the tagline is too generic:

```text
One intelligent health plan built around you.
```

## 2.3 What The Name Means

The four letters are read as the product loop, not as a word:

| Letter | Meaning                                 |
| ------ | --------------------------------------- |
| **A**  | Action — the small step the user takes  |
| **I**  | Insight — what AIVO reads back          |
| **V**  | Vision — the plan that stays ahead      |
| **O**  | Outcome — the progress that accumulates |

This reading is internal. It is never shown to the user as a breakdown.

## 2.4 Positioning

AIVO is:

- an **AI coach**, not a tracker with a chatbot attached;
- **one connected plan**, not four separate apps;
- **Vietnam-first**, built around Vietnamese food, Vietnamese training and the
  Vietnamese context;
- **calm**, never aggressive, never shaming.

Avoid positioning AIVO as:

- a bodybuilding or extreme-transformation tool;
- a generic chatbot;
- a medical device or a clinical diagnosis tool.

---

# 3. Logo

## 3.1 The Mark

The logo lives in:

```text
docs/features/aivo-logo.png
```

The master file is a 1024 × 1024 RGBA PNG. It holds the **mark**, the
**wordmark** and the **tagline** in one lockup, on a transparent canvas.

The mark is the letter **A**, drawn as a rising form: two strokes that lift
from the lower-left to the apex and fall to the lower-right, with the
crossbar rising through the middle. AIVO turns signals into an upward trend.
The mark carries no word inside itself, so it never duplicates the wordmark
next to it.

Anatomy of the mark:

| Part          | Description                                              |
| ------------- | -------------------------------------------------------- |
| Left stroke   | The green stroke that lifts from the lower-left          |
| Apex          | The point where the two strokes meet                      |
| Crossbar      | The stroke that rises through the middle of the form     |
| Green         | `#05874B`, the `mark` token of the palette               |

The mark is the source of every derived asset: the app icon, the splash
icon, the adaptive icons, the favicons and the marks used inside the app.

### 3.1.1 The In-Interface Mark

The Web app draws the mark as an inline SVG in
`apps/web/src/features/landing/components/logo.tsx`, and the Mobile app uses
the generated `brand-mark.png` in its splash and its home screen.

Both render the mark on the `brandDeep` navy tile, with the green of the
`mark` token. They never stretch the mark and never recolor it outside the
palette.

## 3.2 The Logo Grid

The logo is composed of a fixed grid:

```text
┌────────────────────────────────────┐
│                                    │
│   ╭───╮                            │
│  │  ▲  │        AIVO               │
│   ╰───╯                            │
│                                    │
│         [ ]  Better Every Day.     │
│                                    │
└────────────────────────────────────┘
```
Rules:

- the **primary lockup** is the mark plus the wordmark, on one baseline;
- the **vertical lockup** stacks the mark above the wordmark and the tagline;
- the **mark alone** is used when the word "AIVO" is already in the sentence,
  in a tab bar, in a favicon or in an app icon;
- the **tagline is optional** and never competes with the wordmark.

## 3.3 Clear Space

The clear space around the logo is equal to the **height of the mark**.

```text
       ┌──────────────────────────┐
       │        ↕ height           │
       │   ╭───╮                  │
       │  │  ▲  │   AIVO           │
       │   ╰───╯                  │
       │        ↕ height           │
       └──────────────────────────┘
```

No text, image or edge may enter that area.

## 3.4 Minimum Size

| Variant    | Minimum width | Minimum height |
| ---------- | ------------- | -------------- |
| Horizontal | 96 px         | 24 px          |
| Vertical   | 96 px         | 80 px          |
| Mark only  | 16 px         | 16 px          |
| Favicon    | 32 px         | 32 px          |

Below these sizes the tagline is removed first, then the mark is simplified.

## 3.5 Correct Usage

DO:

- use the original file, never a redrawn copy;
- keep the mark, the wordmark and the tagline in their original proportions;
- place the logo on a plain background;
- use the light logo on the dark navy field, and the dark logo on a light field.

DO NOT:

- rotate, skew, mirror or stretch the logo;
- change the colors of any part of the logo;
- place the logo on a busy photo or a noisy gradient;
- add a shadow, a stroke, a glow or an outline;
- rebuild the wordmark in another typeface;
- squeeze the logo into a non-proportional box;
- use the mark as a bullet, a loading spinner or a decorative confetti.

## 3.6 Backgrounds

The mark is drawn on the deep navy field. The following combinations are
approved:

| Logo variant | Background             | Use                                    |
| ------------ | ---------------------- | -------------------------------------- |
| Light logo   | Navy `#0A1F36`         | The default, in the app and on the web |
| Light logo   | White `#FFFFFF`        | Print, documents, partner material     |
| Dark logo    | White `#FFFFFF`        | Light surfaces                         |
| Dark logo    | Light canvas `#F6F9F7` | Light theme surfaces                   |

The green mark on a light background is only allowed for the **mark alone**,
never for the full lockup.

---

# 4. Color Palette

The palette is **navy + green**. It replaces the previous deep-green canvas
with lime accent, which is no longer part of the brand.

The single source of truth for the color tokens is the shared package:

```text
packages/theme/src/colors.ts
```

The Web app consumes it through the CSS variables of
`apps/web/app/globals.css`, the Mobile app through the `Colors` table of
`apps/mobile/src/constants/theme.ts`. Both clients read the same values, so
they never drift apart.

## 4.1 Core Colors

| Token            | Dark theme | Light theme | Role                                            |
| ---------------- | ---------- | ----------- | ----------------------------------------------- |
| `canvas`         | `#0A1F36`  | `#F6F9F7`   | The page background                             |
| `surface`        | `#102B45`  | `#FFFFFF`   | A card or a panel on the canvas                 |
| `surfaceAlt`     | `#163A57`  | `#EEF4F1`   | A secondary surface, insets, rows               |
| `brand`          | `#5CE5A4`  | `#024124`   | The accent: text, borders, icons, focus         |
| `onBrand`        | `#06281D`  | `#FFFFFF`   | The ink on top of the `brand` accent            |
| `brandSurface`   | `#05874B`  | `#05874B`   | The solid brand background                      |
| `brandHover`     | `#046B3B`  | `#046B3B`   | The pressed / hovered solid background          |
| `brandDeep`      | `#0C2136`  | `#0C2136`   | The navy band and the dark cards                |
| `accent`         | `#7FE3B0`  | `#7FE3B0`   | The loud block: the final call to action        |
| `accentHover`    | `#8CE6B5`  | `#8CE6B5`   | The hover variant of the accent block          |
| `accentSoft`     | `#9BE9B8`  | `#9BE9B8`   | The light green, a label on a navy band         |
| `accentSoftInk`  | `#06281D`  | `#06281D`   | The ink on top of the `accentSoft` surface      |
| `accentInk`      | `#06281D`  | `#06281D`   | The text on top of the `accent` surface         |
| `mark`           | `#05874B`  | `#05874B`   | The logo green, the mark on the navy field      |
| `series`         | `#6FA5CE`  | `#35607C`   | The second series of a chart                    |
| `ink`            | `#E6EDF2`  | `#0F1D28`   | The primary text                                |
| `muted`          | `#A8BCC6`  | `#5A6B76`   | The secondary text                              |
| `line`           | `#24425C`  | `#DCE6E1`   | A hairline border                               |
| `mist`           | `#12303F`  | `#E3F4EC`   | A tinted surface, the "soft" panels             |
| `lavender`       | `#221F33`  | `#EEEAFB`   | The secondary tinted panel                      |
| `danger`         | `#F08A8A`  | `#C93A3A`   | The destructive / error color                   |
| `onBrandSurface` | `#FFFFFF`  | `#FFFFFF`   | The text on top of `brandSurface`               |

### 4.1.1 The Two Greens

The green exists in two roles, and they must not be mixed up:

| Role            | Token                                  | Why                                                        |
| --------------- | -------------------------------------- | ---------------------------------------------------------- |
| The **surface** | `brandSurface` `#05874B`               | A solid fill that carries white text as a primary button   |
| The **accent**  | `brand` `#5CE5A4` / `#024124`          | A readable green for text, borders, icons and the focus ring |

`brand` is deliberately theme-dependent: the dark theme needs a lifted mint to
stay readable on the navy canvas, the light theme needs a deep green to stay
readable on the off-white canvas. `brandSurface` stays `#05874B` in both
themes, because it is the color of the logo mark.

### 4.1.2 The Navy Band

`brandDeep` is the navy of the full-bleed band and of the dark cards. It
carries white text at every opacity the interface uses (60% to 90%), plus the
`accentSoft` label. It is **not** the green button background: mixing the two
roles in one token is what broke the contrast of the landing page, and the
roles are now split.

## 4.2 The Navy

The navy is the identity of AIVO. It is a **deep blue-green ink**, never a
pure black, so the product keeps its character in the dark theme.

```text
#0A1F36  Navy 900   the canvas
#102B45  Navy 800   the surface
#0C2136  Navy 850   the full-bleed band and the dark cards
#163A57  Navy 700   the secondary surface
```

## 4.3 The Green

The green is the accent. It marks the **single most important action** on a
screen.

```text
#05874B  Green 600   the solid brand surface and the logo mark
#5CE5A4  Green 400   the accent in the dark theme
#7FE3B0  Mint 300    the loud accent block
#9BE9B8  Mint 200    the light label on a navy band
#024124  Green 900   the accent in the light theme
```

The accent is used deliberately and sparingly:

- it marks the one most important action of a screen;
- it is **never** used as a large background;
- it is never used to color a whole card.

The `accent` block (`#7FE3B0`) is the loudest color of the brand. It appears
only on the final call to action of a flow, on the chat bubble of the coach
and on the accent fills. It always carries `accentInk`.

## 4.4 Contrast Requirements

Every text and background pair MUST reach the WCAG 2.1 AA contrast. The
values below are the ones of the shipped palette, and they are verified by
the test suite of `packages/theme/src/index.test.ts`.

| Pair                                  | Ratio | Verdict       |
| ------------------------------------- | ----- | ------------- |
| `ink` on `canvas` (dark)              | 14.07 | AAA           |
| `ink` on `surface` (dark)             | 12.22 | AAA           |
| `ink` on `surfaceAlt` (dark)          | 9.99  | AAA           |
| `muted` on `canvas` (dark)            | 8.46  | AAA           |
| `brand` on `canvas` (dark)            | 10.46 | AAA           |
| `brand` on `surfaceAlt` (dark)        | 7.43  | AAA           |
| `brand` at 70% on `canvas` (dark)     | 5.80  | AA            |
| `onBrand` on `brand` (dark)           | 9.93  | AAA           |
| `onBrandSurface` on `brandSurface`    | 4.59  | AA            |
| white 60% on `brandDeep`              | 6.63  | AA            |
| white 90% on `brandDeep`              | 13.41 | AAA           |
| `accentSoft` on `brandDeep`           | 11.46 | AAA           |
| `mark` on `brandDeep`                 | 3.56  | AA (graphic)  |
| `series` on `canvas` (dark)           | 6.30  | AA (graphic)  |
| `ink` on `canvas` (light)             | 16.15 | AAA           |
| `muted` on `canvas` (light)           | 5.21  | AA            |
| `brand` on `canvas` (light)           | 11.10 | AAA           |
| `brand` on `surfaceAlt` (light)       | 10.56 | AAA           |
| `onBrand` on `brand` (light)          | 11.77 | AAA           |
| `onBrandSurface` on `brandSurface`    | 4.59  | AA            |
| `accentSoft` on `brandDeep`           | 11.46 | AAA           |
| `mark` on `brandDeep`                 | 3.56  | AA (graphic)  |
| `series` on `canvas` (light)          | 6.36  | AA (graphic)  |
| `danger` on `canvas` (light)          | 4.77  | AA            |

The `mark` and the `series` are graphical objects, not body text, so WCAG
asks for 3:1 instead of 4.5:1.

The color of a state is **never** the only signal. A success, a warning and
an error always carry an icon or a label in addition to the color.

## 4.5 Forbidden Colors

Do NOT introduce:

- lime `#B7F34A` and every other tone of the previous accent;
- the previous deep green `#173B32` as a brand color;
- pure black `#000000` and pure white as a large surface;
- a gradient that mixes two brand colors inside a single element;
- red and green as the only difference between a success and an error.

## 4.6 Gradients

A gradient is allowed only as a **background wash** behind a large surface,
never inside a control.

```text
Allowed:    a canvas gradient from Navy 900 to Navy 800
Allowed:    a radial glow behind the hero of the landing page
Forbidden:  a gradient on a button, a card or a button label
Forbidden:  a gradient on the logo
```

## 4.7 Where The Palette Lives

The palette of this section is the one that ships in `packages/theme`. The
Web app reads it through the `--aivo-*` variables of
`apps/web/app/globals.css`, the Mobile app through the `Colors` table of
`apps/mobile/src/constants/theme.ts`.

Any change to a token value MUST land in three places in the same change:

1. `packages/theme/src/colors.ts`;
2. the `--aivo-*` variables and the `@theme` mapping of
   `apps/web/app/globals.css`;
3. the `Colors` table of `apps/mobile/src/constants/theme.ts`.

A component reads a token and never a hex, so a component keeps working
through a palette change. The contrast test suite of `packages/theme` fails
when a new pair drops below its threshold, so a change is verified before it
ships.

---

# 5. Typography

## 5.1 The Typeface

**Plus Jakarta Sans** is the only typeface of AIVO.

```text
Web:     self-hosted woff2 in apps/web/public/fonts
Mobile:  the same family, loaded through expo-font
```

The web app declares the font in `apps/web/app/globals.css` through the
`--font-sans` token and preloads the Latin and the Vietnamese subsets. The
Vietnamese subset is **mandatory**: Vietnamese diacritics MUST render
correctly everywhere.

Fallback stack:

```text
"Plus Jakarta Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif
```

The Mobile app does not load the brand typeface yet. It uses the platform
system font through the `Fonts` table of
`apps/mobile/src/constants/theme.ts`:

```text
ios / android:  system-ui
web:           the CSS custom properties
```

Adopting Plus Jakarta Sans on Mobile is an open task:

1. add the family to `apps/mobile` through `expo-font`;
2. expose it through the `Fonts` table, so no component hardcodes the name;
3. load it in the root layout, before the first screen renders;
4. include the Vietnamese subset.

Until that task is done, the Mobile app MUST NOT hardcode a font family to
work around the gap.

## 5.2 Weights

| Weight  | Use                                           |
| ------- | --------------------------------------------- |
| 200–300 | Large display text on the landing page        |
| 400     | Body text, form inputs, labels                |
| 500     | Buttons, navigation, active states            |
| 600–700 | Section headings, metric values, the wordmark |

## 5.3 Scale

| Role       | Size (Web) | Size (Mobile) | Line height |
| ---------- | ---------- | ------------- | ----------- |
| Display    | 56 – 72 px | 34 – 40 px    | 1.05        |
| Title      | 36 – 44 px | 28 – 32 px    | 1.15        |
| Heading    | 24 – 30 px | 22 – 26 px    | 1.25        |
| Subheading | 18 – 20 px | 18 px         | 1.35        |
| Body       | 16 px      | 16 px         | 1.55        |
| Small      | 14 px      | 14 px         | 1.45        |
| Caption    | 12 px      | 12 px         | 1.40        |
| Metric     | 28 – 36 px | 26 – 32 px    | 1.10        |

The Vietnamese text is longer than the English text. The line height of every
block of Vietnamese copy MUST stay at or above the values above. A line
length of **45 – 75 characters** is the target.

## 5.4 Rules

DO:

- use sentence case for the interface copy;
- use ALL CAPS only for a short eyebrow label;
- keep a metric aligned on the decimal separator;
- use tabular figures for a column of numbers.

DO NOT:

- use a second typeface;
- use a condensed or an italic cut of Plus Jakarta Sans;
- render body text below 14 px;
- stretch the letter-spacing of a paragraph;
- use ALL CAPS for a sentence.

## 5.5 Numerals

Vietnamese uses the **dot** as the decimal separator and the **comma** as the
thousand separator.

```text
1.840 kcal
8.240 bước
12,4 kg
```

The formatting helpers of `@aivo/i18n` produce the separator of the locale and
MUST be used instead of a manual `toLocaleString`. See
`docs/features/dark-mode-localization.md`.

---

# 6. Asset Placement

## 6.1 The Web App

| Asset      | Location                                            |
| ---------- | --------------------------------------------------- |
| Logo mark  | `apps/web/src/features/landing/components/logo.tsx` |
| Page title | `apps/web/app/layout.tsx`                           |
| Favicon    | `apps/web/app/icon.png`                             |
| Apple icon | `apps/web/app/apple-icon.png`                      |

The navbar and the footer show the **mark plus the wordmark**. The mark is
`aria-hidden` and the wordmark carries the accessible name.

The favicon and the Apple icon are generated from `docs/features/aivo-logo.png`
and MUST NOT be hand-drawn.

## 6.2 The Mobile App

| Asset              | Location                                           |
| ------------------ | -------------------------------------------------- |
| App icon           | `apps/mobile/assets/images/icon.png`               |
| iOS icon variants  | `apps/mobile/assets/images/ios-icon-*.png`         |
| Splash icon        | `apps/mobile/assets/images/splash-icon.png`        |
| Android adaptive   | `apps/mobile/assets/images/android-icon-*.png`     |
| Favicon (web)      | `apps/mobile/assets/images/favicon.png`            |
| Mark (in app)      | `apps/mobile/assets/images/brand-mark*.png`        |

The splash screen uses the navy canvas of the dark theme. When the palette
changes, the `backgroundColor` of the `expo-splash-screen` plugin in
`apps/mobile/app.json` MUST be updated to the new `canvas` value in the same
commit.

The app name in `apps/mobile/app.json` MUST be `AIVO`, not `mobile`.

The iOS icon is declared with its three system appearances:

```json
"icon": {
  "dark": "./assets/images/ios-icon-dark.png",
  "light": "./assets/images/ios-icon-light.png",
  "tinted": "./assets/images/ios-icon-tinted.png"
}
```

## 6.3 The Source Asset

The master file lives in:

```text
docs/features/aivo-logo.png
```

It is a 1024 × 1024 RGBA PNG. Derived assets (icons, favicons, splash
screens) are generated **from** this file and never hand-edited.

The generator is:

```text
scripts/generate-brand-assets.py
```

It has no third-party dependency: it decodes and encodes the PNG by itself, so
it runs anywhere Python 3 runs. Run it after every change of the master file:

```bash
python3 scripts/generate-brand-assets.py
```

The script extracts the mark from the master file, keeps its proportion and
writes every derived asset. It never redraws the mark.

---

# 7. Voice & Tone

## 7.1 Voice

AIVO speaks as a **calm, knowledgeable coach**.

| AIVO IS          | AIVO IS NOT                       |
| ---------------- | --------------------------------- |
| Encouraging      | Shaming                           |
| Specific         | Vague                             |
| Honest           | Over-promising                    |
| Calm             | Urgent                            |
| Vietnamese-first | Translated-from-English           |
| A coach          | A cheerleader or a drill sergeant |

## 7.2 Principles

1. **Encourage, never shame.**
   Compare the user with their own yesterday, never with an idealized
   standard.

2. **One action at a time.**
   A screen offers one clear next step.

3. **Explain the why.**
   A recommendation is followed by a one-line reason.

4. **Admit the limits.**
   AIVO never invents a measurement and never presents a guess as a fact.

5. **Respect the rest day.**
   A recovery day is a successful day, never a failed one.

## 7.3 Vocabulary

Use:

| Instead of      | Use                                    |
| --------------- | -------------------------------------- |
| workout         | buổi tập / session / workout           |
| cheat meal      | bữa ăn linh hoạt / flexible meal       |
| caloric deficit | chênh lệch calorie / calorie gap       |
| streak lost     | chuỗi ngày bị gián đoạn / streak break |
| burn            | tiêu hao / calories burned             |

The product copy is written in **Vietnamese by default**, not translated into
it. The English copy exists for the English locale.

## 7.4 Emoji

Emoji are used as a **status marker** in the missions and the streak surfaces
only, never as a substitute for a label.

```text
🔥  streak
❄️  streak freeze
✓   completed
○   pending
✕   missed
```

Emoji are never used in the navigation, in a heading or in a button label.

---

# 8. Iconography

The icon system of AIVO is **Ionicons**, installed in the Mobile app through
`@expo/vector-icons`. The Web app draws the few icons it needs as inline
SVG, in the same visual weight.

Rules:

- an icon is always paired with a label, unless the meaning is universal
  (a back arrow, a close button);
- an icon is always `aria-hidden` when a text label is present;
- an icon inherits the color of its text;
- the optical size of an icon matches the size of its label;
- a filled icon is used for the **selected** state of a navigation item, an
  outlined icon for the unselected state.

The icon must not be the only indication of a state. The color, the shape and
the label carry the meaning together.

A new icon library MUST NOT be introduced for a single screen. When a
reusable icon set is genuinely needed, it is added once, in the shared place
of the client that uses it.

---

# 9. Naming Of Technical Resources

The technical name follows the brand name.

```text
Repository folder:  htdung-aivo
Package scope:     @aivo/*
App slugs:         aivo-mobile, aivo-web, aivo-api
```

Rules:

- use the `aivo` prefix, never `aivoapp`, `ai-vo` or `aivofit`;
- name a package after its domain, not after a feature of a screen
  (`@aivo/theme`, not `@aivo/colors-dark`);
- the API base URL is `api.aivo.app`;
- the deep-link scheme is `aivo://`.

---

# 10. Accessibility

The brand must never reduce the accessibility of the product.

- every color pair of the interface reaches WCAG 2.1 AA;
- a state is never expressed by color alone;
- the logo is `aria-hidden` when the wordmark carries the name;
- the focus ring uses the `brand` color of the active theme with a visible
  offset;
- the minimum touch target is 44 × 44 pt on Mobile;
- the dark theme is the default, and the light theme keeps the same
  relationships between the colors;
- `prefers-reduced-motion` is respected by every branded animation.

---

# 11. Do & Don't

```text
DO
✓  Use the original logo file
✓  Keep the clear space and the minimum sizes
✓  Use the accent on the single most important action
✓  Use the brand typeface, with the Vietnamese subset
✓  Write the brand name as AIVO
✓  Speak as a calm, specific coach
✓  Celebrate the consistency, never the intensity

DON'T
✗  Recolor, rotate, stretch or add effects to the logo
✗  Use the accent as a large background
✗  Introduce a second typeface
✗  Use a gradient inside a control
✗  Express a state by color alone
✗  Introduce the previous lime accent
✗  Write the brand name as Aivo, aivo or AiVo
✗  Shame the user for a missed day
```

---

# 12. Checklist Before Shipping A Screen

```text
1. The logo is the original file, with its clear space
2. The colors come from @aivo/theme, not from a hardcoded hex
3. The accent marks exactly one action per screen
4. The type is the brand typeface, at a size of at least 14 px
5. The copy is written in Vietnamese first, and is calm and specific
6. Every state carries a label or an icon, not only a color
7. The light and the dark theme both keep the contrast of the palette
8. The brand name is written as AIVO
```

---

# 13. Related Documents

| Document                    | Covers                             |
| --------------------------- | ---------------------------------- |
| `navigation.md`             | The destinations and the routing   |
| `landing-page.md`           | The marketing surface and its copy |
| `dark-mode-localization.md` | The theme and the two locales      |
| `dashboard.md`              | The main product surfaces          |
| `daily-missions-streak.md`  | The streak and the mission visuals |
| `api-reference.md`          | The technical contract             |
