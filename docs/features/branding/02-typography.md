> [AIVO Brand Guidelines](README.md) · Part 2 of 2 · [← Previous](01-overview.md)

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
`docs/features/dark-mode-localization/README.md`.

---

# 6. Asset Placement

## 6.1 The Web App

| Asset             | Location                                            |
| ----------------- | --------------------------------------------------- |
| Logo mark       | `apps/web/src/features/landing/components/logo.tsx` |
| Page title        | `apps/web/app/layout.tsx`                           |
| Favicon           | `apps/web/app/favicon.ico`                          |
| Favicon (vector)  | `apps/web/app/icon.svg`                             |
| Icon              | `apps/web/app/icon.png`                             |
| Apple icon        | `apps/web/app/apple-icon.png`                      |
| Web manifest      | `apps/web/app/manifest.webmanifest`                 |
| Manifest icons    | `apps/web/public/icons/aivo-*.png`                  |

The navbar and the footer show the **mark plus the wordmark**. The mark is
`aria-hidden` and the wordmark carries the accessible name.

The favicon, the Apple icon, the icon of the manifest and the vector icon
show the **badge of the brand**: the soft green tile with the delta peak
inside it. They are generated from the shared geometry of
`packages/theme/src/mark.ts` and MUST NOT be hand-drawn.

The links of the tab are declared in the `icons` field of the metadata of
`apps/web/app/layout.tsx`. The vector icon comes first, so a browser that
understands it shows the logo of the brand at every size of the tab.

## 6.2 The Mobile App

| Asset              | Location                                           |
| ------------------ | -------------------------------------------------- |
| App icon           | `apps/mobile/assets/images/icon.png`               |
| iOS icon variants  | `apps/mobile/assets/images/ios-icon-*.png`         |
| Splash icon        | `apps/mobile/assets/images/splash-icon.png`        |
| Android adaptive   | `apps/mobile/assets/images/android-icon-*.png`     |
| Favicon (web)      | `apps/mobile/assets/images/favicon.png`            |
| Mark (in app)      | `apps/mobile/src/components/aivo-logo.tsx`         |
| Mark (tab bar)     | `apps/mobile/assets/images/tabIcons/aivo-mark*.png` |

The favicon of the mobile web target shows the same badge of the brand as
the favicon of the Web app, so the tab of the browser carries the same logo on
both clients.

The splash screen uses the navy canvas of the dark theme. When the palette
changes, the `backgroundColor` of the `expo-splash-screen` plugin in
`apps/mobile/app.json` MUST be updated to the new `canvas` value in the same
commit.

The app name in `apps/mobile/app.json` MUST be `AIVO`, not `mobile`.

The name of the app on the iOS home screen is the `CFBundleDisplayName` of
the `Info.plist`. It MUST be `AIVO`: the `ios/` folder is generated, so the
name is written by the prebuild from the `name` of `apps/mobile/app.json`,
and a stale `ios/` folder keeps the old name until the next prebuild.

The iOS icon is declared with its three system appearances:

```json
"icon": {
  "dark": "./assets/images/ios-icon-dark.png",
  "light": "./assets/images/ios-icon-light.png",
  "tinted": "./assets/images/ios-icon-tinted.png"
}
```

## 6.3 The Source of the Raster Assets

The master file of the logo is:

```text
docs/features/branding/aivo-logo.png
```

The derived assets are rendered from the shared geometry, and the geometry
lives in:

```text
packages/theme/src/mark.ts
```

The geometry is the source of truth. It holds the path of the mark, the
tight view box of the shape and the tokens of the badge: its radius, its
hairline and the two opacities of the tile.

The master file of the logo is rebuilt from that same geometry by:

```bash
python3 scripts/build-brand-master.py
```

The renderer that turns that path into pixels lives in:

```text
packages/theme/src/mark-render.ts
```

It has no third-party dependency: it fills the path with the scanline
algorithm, so the shape is filled exactly as the vector describes it, and it
anti-aliases the edges, so the icon is smooth at every size the platform asks
for.

The renderer of the badge and of the mark lives in:

```text
packages/theme/src/brand-mark-render.ts
```

It draws the translucent tile, the hairline border and the gradient of the
mark, so the app icon and the favicon are the same badge as the interface.

The generator of the assets is:

```text
scripts/generate-brand-assets.mjs
```

It writes every derived asset and never redraws the mark by hand. Run it
after every change of the geometry:

```bash
node scripts/generate-brand-assets.mjs
```

The mark of the tab bar is generated by its own script, which uses the same
renderer:

```bash
node scripts/generate-aivo-mark.mjs
```

The icons of the browser tab are generated by their own script, which uses
the same renderer and the geometry of the badge:

```bash
node scripts/generate-tab-icons.mjs
```

A derived asset is never hand-edited. A change goes into the geometry, and
the assets are regenerated from it.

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

---

[AIVO Brand Guidelines](README.md) · Part 2 of 2 · [← Previous](01-overview.md)
