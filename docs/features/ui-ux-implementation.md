# UI/UX — Implementation Notes

> Feature: The design system and the experience contract of AIVO
> Specification: [`docs/features/ui-ux.md`](./ui-ux.md)
> Status: Implemented, with the open gaps of section 18 of the specification

This document records where the design system of AIVO lives, how the two
clients consume it, and every place where the shipped product deviates from
the specification.

---

## 1. What was built

The UI/UX specification is not a new feature: it is the description of the
interface that the product already has. This note therefore records the
**location of every rule**, so a change has one obvious home.

```text
packages/theme   the color tokens, the single source of truth
packages/i18n    the locales, the dictionaries, the formatters
packages/ui      the shared primitives (currently unused — see U-01)
apps/web         the Web interface and its CSS variables
apps/mobile      the Mobile interface and its theme constants
```

---

## 2. The layers

| Layer | Package / path | Responsibility |
| ----- | -------------- | -------------- |
| Colors | `packages/theme/src/colors.ts` | `ThemePalette`, `darkPalette`, `lightPalette`. The only place a color value is written. |
| Colors (Web) | `apps/web/app/globals.css` | The `--aivo-*` CSS variables of the Tailwind v4 `@theme` block. |
| Colors (Mobile) | `apps/mobile/src/constants/theme.ts` | The `Colors` table, read by `useTheme()`. |
| Typography | `apps/web/app/globals.css` | The `@font-face` of Plus Jakarta Sans and the `--font-sans` variable. |
| Typography (Mobile) | `apps/mobile/src/constants/theme.ts` | `fonts.sans = "system-ui"`. |
| Copy | `packages/i18n/src/dictionaries/*` | Every user-facing sentence, in `vi` and `en`. |
| Copy (formatting) | `packages/i18n/src/format.ts` | `formatNumber`, `formatDate`, `formatRelativeTime`. |
| Errors | `packages/i18n/src/auth-error.ts` | The mapping of an API error code to a localized sentence. |
| Layout | `apps/web/src/features/navigation/app-shell.tsx` | The sidebar, the rail and the bottom navigation. |
| Layout (Mobile) | `apps/mobile/src/app/(tabs)/_layout.tsx` | The bottom tab bar. |
| Primitives | `packages/ui/src/*` | The `Button`, the `Card`, the `Code`. Unused — see U-01 and U-14. |

### 2.1 The tokens

The color tokens have **roles**, not names. `brand` is the readable green
that carries text, borders, icons and the focus ring; `brandSurface` is the
solid green of the primary button; `brandDeep` is the navy of the full-bleed
bands and of the dark cards; `accent` is the loud block of the final call to
action.

Both clients read the same values:

```text
packages/theme/src/colors.ts
        │
        ├──> apps/web/app/globals.css      (CSS variables, --aivo-*)
        └──> apps/mobile/src/constants/theme.ts   (the Colors table)
```

A change of a color is therefore a change in one file, and the two clients
move together.

### 2.2 The Web CSS variables

`globals.css` maps the 24 tokens of the palette onto CSS variables:

```text
--aivo-canvas        --aivo-surface      --aivo-surface-alt
--aivo-brand         --aivo-on-brand     --aivo-brand-surface
--aivo-brand-hover   --aivo-brand-deep
--aivo-accent        --aivo-accent-hover --aivo-accent-soft
--aivo-accent-soft-ink --aivo-accent-ink
--aivo-mark          --aivo-series
--aivo-ink           --aivo-muted        --aivo-line
--aivo-mist          --aivo-lavender     --aivo-danger
--aivo-on-brand-surface
```

The dark palette is the default. The light palette is applied by the
`.light` class, and the change is driven by `useTheme()` on the Web and by
the `useColorScheme` hook on Mobile.

---

## 3. The deviations from the specification

Every deviation is listed here and repeated in section 18 of the
specification, so the two documents never disagree.

| # | Deviation | Where |
| - | --------- | ----- |
| **U-01** | The shared primitives of `packages/ui` are never imported. Each client repeats the panel, the metric tile, the button, the empty state and the error state. | `packages/ui/src/*` |
| **U-02** | The Mobile coach screens and the Mobile home screen hardcode Vietnamese. | `apps/mobile/src/features/coach/screens/*.tsx`, `apps/mobile/src/app/(tabs)/home/index.tsx` |
| **U-03** | The Mobile home screen renders the sign-out and the navigation shortcuts as a stack of buttons under the dashboard. | `apps/mobile/src/app/(tabs)/home/index.tsx` |
| **U-04** | `SettingsScreen` exists but is not mounted. The routes `/profile/appearance` and `/profile/language` render `NavigationPlaceholder`. | `apps/mobile/src/features/settings/settings-screen.tsx`, `apps/mobile/src/app/(tabs)/profile/{appearance,language}/index.tsx` |
| **U-05** | Every signed-in Web screen renders a `<main>` inside the `<main id="main">` of the shell. | `apps/web/src/features/navigation/app-shell.tsx` + each screen |
| **U-06** | The dashboard and the weekly report format their numbers with a template literal or `toLocaleString()` without a locale, instead of `formatNumber` of `@aivo/i18n`. | `apps/web/src/features/dashboard/*`, `apps/web/src/features/weekly-report/*` |
| **U-07** | The chart date axis uses `DD/MM` in both locales. | `apps/web/src/features/dashboard/*`, `apps/mobile/src/features/dashboard/*` |
| **U-08** | Five different radii coexist on the Web surfaces. | `apps/web/src/features/*` |
| **U-09** | The landing page uses the forbidden lime `rgba(183,243,74,…)` in two radial washes. | `apps/web/src/features/landing/components/product-preview.tsx`, `.../personalization-section.tsx` |
| **U-10** | The Mobile app does not load Plus Jakarta Sans; it uses `system-ui`. | `apps/mobile/src/constants/theme.ts` |
| **U-11** | The spacing and the radius scales are duplicated in six feature theme files of the Mobile app. | `apps/mobile/src/features/{dashboard,coach,analysis,schedule,nutrition,onboarding}/theme.ts` |
| **U-12** | The Mobile tab bar uses PNG icons, the Web uses Lucide. | `apps/mobile/src/app/(tabs)/_layout.tsx` |
| **U-13** | The theme and the language controls sit in the header of the signed-in Home screen. | `apps/web/src/features/dashboard/dashboard-screen.tsx` |
| **U-14** | `packages/ui` holds the primitives of the Turbo template (`Code`, a `Card` with a UTM link, a `Button` with an `alert`). | `packages/ui/src/code.tsx`, `card.tsx`, `button.tsx` |
| **U-15** | The Web dashboard replaces the whole screen with a spinner on every period change; the Mobile dashboard keeps the previous period visible. | `apps/web/src/features/dashboard/dashboard-screen.tsx` |
| **U-16** | The Mobile home screen stacks four buttons under the dashboard, one of them with a hardcoded label. | `apps/mobile/src/app/(tabs)/home/index.tsx` |
| **U-17** | Every Web `catch` block stores `caught.message` and renders it, so a failed request shows the raw message of the runtime ("Failed to fetch") to the user. | 14 files under `apps/web/src/features/*` |

---

## 4. The verification that was performed

The audit was executed against the real product, not only against the source.

```text
Read
    The whole source of apps/web and apps/mobile
    packages/theme, packages/i18n, packages/ui, packages/navigation

Verified in the browser (Playwright, the local dev server)
    The landing page has exactly one <h1> and a correct heading order
    The focus ring survives on the form fields:
      outline: 2px solid rgb(92, 229, 164), the brand green
    The signed-in area renders two <main> landmarks
    The landing page uses the lime in two radial washes
    The Web surfaces use five different radii
    A failed request renders "Failed to fetch" on the screen
    No horizontal overflow at 390 px
    The bottom navigation appears below 768 px
```

The focus ring deserves a note. `globals.css` defines `:focus-visible`
**outside** any cascade layer, while Tailwind v4 places its utilities inside
`@layer utilities`. An unlayered rule always beats a layered one, so the
`outline-none` utility of the inputs cannot remove the ring. This was
verified in the browser rather than assumed, and the defect that was
initially suspected was therefore removed from the backlog.

---

## 5. The order of the work

```text
1. U-17  the raw error leaks — it is visible on every failed screen
2. U-02  the hardcoded Vietnamese breaks the English locale
3. U-04  the preferences have no screen on Mobile
4. U-03  the home screen buries its actions
5. U-01  the shared primitives, which remove the repetition everywhere
6. The rest, by impact
```

Each item is a small, verifiable change. U-01 is deliberately last in the
first group: the primitives are worth extracting **after** the screens they
serve have settled, otherwise the primitive encodes the current duplication.

---

## 6. Related documents

- [`docs/features/branding.md`](./branding.md) — the colors, the logo, the tone
- [`docs/features/navigation.md`](./navigation.md) — the destinations and the routes
- [`docs/features/dashboard.md`](./dashboard.md) — the reference screen of the product
- [`docs/features/dark-mode-localization.md`](./dark-mode-localization.md) — the two modes and the two locales
