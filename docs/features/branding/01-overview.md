> [AIVO Brand Guidelines](README.md) · Part 1 of 2 · [Next →](02-typography.md)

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

The mark is the geometric **"A"** of the logo: a sharp **delta peak** whose
two strokes lift from the lower left to the apex and fall to the lower
right, with a clean arch under the peak. It is a solid silhouette, so it has
no counter and it never changes shape with the theme. The mark carries no
word inside itself, so it never duplicates the wordmark next to it.

The master file of the logo is:

```text
docs/features/branding/aivo-logo.png
```

It is a 1024 × 1024 RGBA PNG. It holds the **badge**, the **mark**, the
**wordmark** and the **tagline** in one lockup, on a transparent canvas.

The geometry of the mark and of the badge lives in one place:

```text
packages/theme/src/mark.ts
```

Anatomy of the mark:

| Part       | Description                                             |
| ---------- | ------------------------------------------------------- |
| Left edge  | The edge that lifts from the lower-left to the apex      |
| Apex       | The point where the two edges meet                      |
| Right edge | The edge that falls from the apex to the lower-right     |
| Arch       | The clean curve under the peak                          |
| Green      | `#10B981`, the `mark` token of the palette              |

Anatomy of the badge:

| Part    | Description                                                    |
| ------- | -------------------------------------------------------------- |
| Tile    | The soft square, `rx=18` on a `60 × 60` space                 |
| Fill    | `#10B981` at 12% opacity, so the field behind it keeps depth   |
| Border  | `#10B981` at 40% opacity, `1.5` wide: the hairline of the brand |
| Mark    | The delta peak, painted with the gradient of the brand          |

The mark is the source of every derived asset: the app icon, the splash
icon, the adaptive icons, the favicons and the marks used inside the app.
No surface of AIVO draws its own version of it.

The mark is drawn in a **60 × 60** space, so a renderer scales the whole
lockup with a single number. The shape itself only fills the middle of that
space, so a renderer that draws the mark alone uses the **tight view box**
of `AIVO_MARK_TIGHT_VIEW_BOX`, which is a square crop of the shape. The
mark then fills its own square and never looks smaller than the icon next to
it.

The tight box is **square** on purpose. The rasterizer of the brand scales a
shape by the width of its box and centres it, so a box that is taller than
it is wide would push the shape out of the image. The square keeps the
proportions of the mark: a renderer that scales it never stretches it.

### 3.1.0 The New Mark (2026-11-24)

The mark of the brand was replaced by a new one: a **taller and narrower
delta**, whose two legs fall further apart and whose tips are cut at a
sharper angle than the mark they replace. The apex sits at `y = 10.74` and
the legs reach `y = 43.94`, so the shape is taller than it is wide.

Only the geometry changed. The color of the mark, the gradient of the brand,
the badge and the whole pipeline that draws the assets are untouched: the
path in `packages/theme/src/mark.ts` is the source of every asset, so the
derived files were regenerated with the same scripts as before.

```bash
node scripts/generate-aivo-mark.mjs
node scripts/generate-brand-assets.mjs
node scripts/generate-tab-icons.mjs
```

The tight box of the new mark is `13.395 10.74 33.21 33.21`: it holds the
whole shape and it is square, so the rasterizer never overflows it.

### 3.1.1 The In-Interface Mark

The Web app draws the mark as an inline SVG in
`apps/web/src/features/landing/components/logo.tsx`, and the Mobile app draws
it with `react-native-svg` in
`apps/mobile/src/components/aivo-logo.tsx`. Only the renderer differs: the
two clients read the same path, so they never drift apart.

Both render the badge: the translucent green tile with the hairline green
border and the mark inside it, painted with the gradient of the brand. They
never stretch the mark and never recolor it outside the palette.

The mark of the tab bar of the Mobile app is the same shape, generated by
`scripts/generate-aivo-mark.mjs` from the same geometry, as a template image
the bar tints with its own colour.

The app icon, the splash icon, the adaptive icons and the favicons are
rasterized from the same geometry by
`scripts/generate-brand-assets.mjs`. The icon on the home screen of the
device is therefore the logo of the product, not a second drawing of it.

### 3.1.2 The Mark Of The Landing Page

The landing page is the marketing surface, and it carries the lockup of the
brand: the **badge** with the **mark** inside it, the wordmark and the
tagline. The geometry of the badge and of the mark lives in one place:

```text
packages/theme/src/mark.ts
```

The badge is a translucent green tile with a hairline green border, and the
mark is a sharp delta peak with a clean arch.

The lockup itself is drawn in
`apps/web/src/features/landing/components/logo.tsx` (`LandingBrandLockup`).
The wordmark paints the letters "VO" with the gradient of the accent, and
the tagline sits under the wordmark, smaller than anything else on the line.

The landing lockup and the lockup of the product are the same lockup. The
marketing surface and the product show the same badge, so the brand never
changes shape between the page and the app.

### 3.1.3 The Mark Of The Browser Tab

The browser tab, the Apple touch icon and the icon of an installed web
application show the **badge of the brand**: the soft green tile with the
delta peak inside it.

The reason is simple: the tab of the browser is the first thing a visitor
sees of the site, and it sits right next to the navbar of the landing page.
Both show the same badge, so the brand never changes shape between the tab
and the page.

The geometry is the one of `packages/theme/src/mark.ts`, and the
renderer is `packages/theme/src/tab-icon.ts`. The icon is generated by:

```bash
node scripts/generate-tab-icons.mjs
```

The generated assets are:

| Asset                     | Location                            | Size            |
| ------------------------- | ----------------------------------- | --------------- |
| Favicon (multi size)      | `apps/web/app/favicon.ico`          | 16, 32, 48     |
| Favicon (vector)          | `apps/web/app/icon.svg`             | scalable        |
| Icon                      | `apps/web/app/icon.png`             | 512             |
| Apple touch icon          | `apps/web/app/apple-icon.png`       | 180             |
| Web manifest icon         | `apps/web/public/icons/aivo-*.png`  | 192, 512        |
| Favicon (mobile web)      | `apps/mobile/assets/images/favicon.png` | 48          |

The icon of the manifest is declared in `apps/web/app/manifest.webmanifest`,
and the links of the tab are declared in the metadata of
`apps/web/app/layout.tsx`. A derived asset is never hand-edited: a change
goes into the geometry, and the assets are regenerated from it.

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
| `mark`           | `#10B981`  | `#10B981`   | The logo green, the mark on the navy field      |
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
#10B981  Mint 500    the logo mark
#05874B  Green 600   the solid brand surface
#5CE5A4  Green 400   the accent in the dark theme
#7FE3B0  Mint 300    the loud accent block
#9BE9B8  Mint 200    the light label on a navy band
#024124  Green 900   the accent in the light theme
```

The green `#10B981` is the color of the **mark** alone. It is never a
background of a control and never a body text: on the light canvas it
carries a contrast of about 2.4 to 1, so it lives on the navy field and on
the deep green field of the brand, and nowhere else.

On the navy `brandDeep` it carries a contrast of 6.44 to 1, so it clears
WCAG AA for a graphic object with a wide margin.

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
| `mark` on `brandDeep`                 | 6.44  | AA (graphic)  |
| `series` on `canvas` (dark)           | 6.30  | AA (graphic)  |
| `ink` on `canvas` (light)             | 16.15 | AAA           |
| `muted` on `canvas` (light)           | 5.21  | AA            |
| `brand` on `canvas` (light)           | 11.10 | AAA           |
| `brand` on `surfaceAlt` (light)       | 10.56 | AAA           |
| `onBrand` on `brand` (light)          | 11.77 | AAA           |
| `onBrandSurface` on `brandSurface`    | 4.59  | AA            |
| `accentSoft` on `brandDeep`           | 11.46 | AAA           |
| `mark` on `brandDeep`                 | 6.44  | AA (graphic)  |
| `series` on `canvas` (light)          | 6.36  | AA (graphic)  |
| `danger` on `canvas` (light)          | 4.77  | AA            |

The `mark` and the `series` are graphical objects, not body text, so WCAG
asks for 3:1 instead of 4.5:1.

The color of a state is **never** the only signal. A success, a warning and
an error always carry an icon or a label in addition to the color.

## 4.5 Forbidden Colors

Do NOT introduce:

- lime `#18FC03` and `#B7F34A` and every other tone of the previous accent;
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

[AIVO Brand Guidelines](README.md) · Part 1 of 2 · [Next →](02-typography.md)
