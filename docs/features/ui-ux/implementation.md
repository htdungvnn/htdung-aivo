# UI/UX — Implementation Notes

> Feature: The design system and the experience contract of AIVO
> Specification: [`docs/features/ui-ux/README.md`](README.md)
> Status: Implemented — the thirty-two gaps of section 18 of the specification are closed

This document records where the design system of AIVO lives, how the two
clients consume it, and every decision that a reader of the specification
would otherwise have to guess.

---

## 1. What was built

The UI/UX specification is not a new feature: it is the description of the
interface that the product already has. This note therefore records the
**location of every rule**, so a change has one obvious home.

```text
packages/theme   the color tokens, the single source of truth
packages/i18n    the locales, the dictionaries, the formatters
packages/ui      the shared Web primitives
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
| Typography (Web) | `apps/web/app/globals.css` | The `@font-face` of Plus Jakarta Sans and the `--font-sans` variable. |
| Typography (Mobile) | `apps/mobile/src/constants/brand-font.ts` | `BRAND_FONT_FAMILY`, the name of the bundled variable font. |
| Typography (Mobile, components) | `apps/mobile/src/components/aivo-text.tsx`, `.../aivo-input.tsx` | The two components that apply the typeface. |
| Copy | `packages/i18n/src/dictionaries/*` | Every user-facing sentence, in `vi` and `en`. |
| Copy (formatting) | `packages/i18n/src/format.ts` | `formatNumber`, `formatDate`, `formatRelativeTime`. |
| Copy (errors) | `packages/i18n/src/error-message.ts` | The mapping of an API error code to a localized sentence. |
| Layout | `apps/web/src/features/navigation/app-shell.tsx` | The sidebar, the rail and the bottom navigation. |
| Layout (Mobile) | `apps/mobile/src/app/(tabs)/_layout.tsx` | The bottom tab bar. |
| Primitives (Web) | `packages/ui/src/*` | `Button`, `Card`, `Panel`, `EmptyState`, `ErrorState`, `Metric`, `LoadingScreen`, `ErrorScreen`. |
| Primitives (Mobile) | `apps/mobile/src/components/{panel,empty-state,error-state,metric}.tsx` | The Mobile equivalents. |
| Scale (Mobile) | `apps/mobile/src/constants/feature-scale.ts` | `FeatureSpacing` and `FeatureRadius`, re-exported per feature. |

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

The radius scale lives in the same file, as `--radius-control`,
`--radius-card`, `--radius-panel`, `--radius-hero` and `--radius-pill`. A
surface never writes its radius out: it names one of these, so the surfaces
of the product read as one system.

### 2.3 The error-message layer

`packages/i18n/src/error-message.ts` turns an API error code into a
sentence in the language of the visitor.

```text
apiErrorKey(code)       the dictionary key of a code
apiErrorMessage(locale, code)   the sentence of a code in a locale
```

**The rule it enforces:** the interface never shows the raw message of a
failure. A screen stores a sentence, not a message, and the sentence follows
the locale. A failure without a code — a network error, a timeout, a
malformed answer — falls back to the copy of the screen, so the interface
never leaks the internals of the client.

The Web reads the layer through the `useFailureMessage` hook
(`apps/web/src/features/settings/use-failure-message.ts`), which every
screen calls instead of catching an error by hand.

---

## 3. The decisions that the specification does not fix

### 3.1 The shared primitives are Web-only

`packages/ui` holds `Button`, `Card`, `Panel`, `EmptyState`, `ErrorState`,
`Metric`, `LoadingScreen` and `ErrorState`. They render DOM elements, so the
Mobile client cannot import them.

The Mobile equivalents live in `apps/mobile/src/components/`:

```text
packages/ui/src/panel.tsx                 →  apps/mobile/src/components/panel.tsx
packages/ui/src/empty-state.tsx            →  apps/mobile/src/components/empty-state.tsx
packages/ui/src/error-state.tsx            →  apps/mobile/src/components/error-state.tsx
packages/ui/src/metric.tsx                 →  apps/mobile/src/components/metric.tsx
```

The duplication is deliberate and it is the direct consequence of the
architecture: a shared package that renders DOM elements cannot render React
Native elements. The two sets keep the **same contract** — the same props,
the same states, the same accessibility semantics — and only the renderer
differs. The Web reads the Tailwind tokens of `globals.css`; the Mobile reads
`paletteFor(mode)` of `@aivo/theme`.

Tailwind scans the shared package, so the utility classes of the primitives
reach the stylesheet:

```css
@source "../../../packages/ui/src";
```

### 3.2 The Mobile typeface

The Mobile app loads Plus Jakarta Sans from its own assets folder, as a
variable font that carries the whole range from 200 to 800 and the full
Vietnamese charset:

```text
apps/mobile/assets/fonts/PlusJakartaSans.ttf
apps/mobile/assets/fonts/OFL.txt
```

`expo-font` cannot load a `.woff2` as a bundled asset, so the `.ttf` is the
format of the Mobile copy. The font is loaded by `useBrandFont`
(`apps/mobile/src/hooks/use-brand-font.ts`), and the splash overlay waits for
it, so the interface never flashes the system typeface.

Every text and every field of the app renders through `AivoText` or
`AivoInput`. A screen never names a typeface of its own, and a test
(`apps/mobile/src/features/settings/brand-font.test.ts`) fails if a screen
imports `Text` or `TextInput` directly from `react-native`.

### 3.3 The Mobile tab icons are vectors

The tab bar draws its icons with the native symbols of the platform:
`NativeTabs.Trigger.Icon` takes `sf` on iOS and `md` on Android. The
mapping lives in `apps/mobile/src/features/navigation/tab-icons.ts`, and the
PNG icons and their generator were removed. The Coach destination keeps the
custom AIVO mark, because the brand mark is not a system symbol.

### 3.4 The Mobile scale is shared

The spacing and the radius values lived in six feature theme files. They now
live once, in `apps/mobile/src/constants/feature-scale.ts`, and every feature
re-exports them under its own name (`CoachSpacing`, `DashboardRadius`), so a
screen keeps reading the familiar name while there is only one table to
change.

---

## 4. The gaps that are closed

Every gap of section 18 of the specification is closed. The table below
records what each one became, so a reader never has to open the diff.

| # | What it became |
| - | -------------- |
| **U-01** | `packages/ui` holds the shared Web primitives; the Web dashboard and the missions widget use them. |
| **U-02** | The Mobile coach screens read the dictionaries of `@aivo/i18n`; the English locale is complete. |
| **U-03** | The Mobile home screen shows the coach as its primary action, above the dashboard. |
| **U-04** | `SettingsScreen` is mounted; `/profile/appearance` and `/profile/language` open it. |
| **U-05** | The signed-in Web screens render a `<div>`, never a second `<main>`. |
| **U-06** | `formatNumber` and `formatWeight` of `@aivo/i18n` format every number. |
| **U-07** | `shortDateLabel` of `@aivo/i18n` orders the axis of the charts by the locale. |
| **U-08** | Every Web surface names one of the radius tokens of `globals.css`. |
| **U-09** | The forbidden lime is gone from the landing page. |
| **U-10** | The Mobile app loads the brand typeface from its own assets. |
| **U-11** | The Mobile spacing and radius scale lives in one file. |
| **U-12** | The Mobile tab bar draws the platform symbols; the PNG icons are gone. |
| **U-13** | The theme and the language controls live in the profile of the Web client. |
| **U-14** | The Turbo primitives are deleted; `packages/ui` holds only the primitives of the product. |
| **U-15** | The Web dashboard keeps the previous period visible while the next one loads. |
| **U-16** | The Mobile home screen shows two actions; the sign-out lives in the profile. |
| **U-17** | Every Web `catch` stores a localized sentence, never `caught.message`. |

### 4.1 The follow-up audit of the 15th of November

The seventeen gaps were closed on the 15th of November of 2026. A second
pass over the running product — the Web client in a real browser and the
Mobile client on a physical iPhone — found three defects that the first pass
had not reached. They are closed as well.

| # | What it was | What it became |
| - | ----------- | --------------- |
| **U-18** | The placeholder of a route that is not built yet opened a `<h1>`. The Plan and the Profile carry their own `<h1>`, so those two screens carried two titles and a screen reader announced both. | The placeholder opens a `<h2>`. `apps/web/src/features/navigation/headings.test.tsx` renders it and fails if it ever opens a heading of level one again. |
| **U-19** | Every Web screen that failed to load opened a second `<h1>` for the failure, next to the `<h1>` of the screen itself. The eight error branches each repeated the panel, the button and the spacing of their own. | The eight error branches use the shared `ErrorState` of `@aivo/ui`, which takes a `headingLevel`. A state that replaces the whole screen opens level one; a state that sits inside a screen opens level two. |
| **U-20** | The Mobile app still showed the raw message of a failure: `caught.message` reached the screen in the nutrition diary, the food scan, the meal plan, the recommendations and the onboarding. A network error therefore showed an English sentence with a host name inside a Vietnamese interface. | `apps/mobile/src/features/settings/failure-message.ts` turns the code of the API into a sentence in the language of the visitor, and `use-failure-message.ts` hands it to the screens. `apps/mobile/src/features/settings/raw-error.test.ts` fails if a screen ever reads `caught.message` again. |

A fourth defect was found in the console of the browser rather than on the
screen: the theme script of the document sets the class and the color scheme
of `<html>` before the first paint, so React reported a hydration mismatch on
every page. The attribute `suppressHydrationWarning` on `<html>` now marks
the difference as the expected one.
`apps/web/src/features/settings/theme-hydration.test.ts` keeps it.

### 4.2 The Mobile audit of the 15th of November

The Web client had been audited twice; the Mobile client had only been read.
A third pass looked at the Mobile client alone, on the physical iPhone and in
the source of the app, and found twelve defects. They are closed as well.

| # | What it was | What it became |
| - | ----------- | --------------- |
| **U-21** | Every layout of the signed-in area set `headerShown: false` and no screen rendered a back affordance of its own. A user who opened the settings or the subscription from the profile had no way back except the tab bar or the edge swipe. | `apps/mobile/src/components/screen-header.tsx` owns the back affordance, the eyebrow and the title of a screen. Every sub-screen of a destination opens with it. |
| **U-22** | The home screen rendered the title of the dashboard and the dashboard rendered the very same title again, under a large animated mark. | The home screen opens with the mark and the greeting of the user. The dashboard keeps the title it owns. |
| **U-23** | The Plan destination was an empty shell: it rendered a title and a sentence while its six sections were implemented and reachable only through a deep link. | The destination lists the five sections of the plan — the day, the week, the nutrition, the workouts and the missions — as the rows of a panel. |
| **U-24** | The Mobile client had no shared button. The sign-in screen owned one and every other screen built its own `Pressable`, so a button of the schedule did not look like a button of the dashboard. | `apps/mobile/src/components/button.tsx` holds the `primary`, `secondary`, `ghost` and `accent` variants, the three sizes and the touch target. `AuthButton` keeps its own contract, because it carries a loading state and a provider icon. |
| **U-25** | The radius of a surface was chosen per screen: `ScheduleRadius.xl`, `CoachRadius.md`, `DashboardRadius.lg`, `FeatureRadius.xl` and a hand-written `borderRadius: 40` on the mark. | Every surface names a radius of `apps/mobile/src/constants/feature-scale.ts`, and the shared `Panel` draws every section of every screen. |
| **U-26** | The type scale of the app was not the type scale of the product: it used sixteen sizes, and 41 of the usages were below the 14 px of the specification. | `apps/mobile/src/constants/typography.ts` holds the roles of section 3.3 of the specification. The screens ask for a role, never for a size, and the copy below 14 px moved to the 12 px of a caption. |
| **U-27** | Six places hardcoded a color: `#F08A8A` for the sign-out of the profile, `#FFFFFF` for the text of a button, `#000000` for the video of a summary. | The hardcoded colors are replaced by the tokens of the palette. The sign-out reads `colors.danger` and the text of a brand surface reads `colors.onBrandSurface`. The white of a camera overlay stays, because it sits on live video and not on a surface of the theme. |
| **U-28** | The accent marked more than one action: the coach home painted both the badge of the readiness and the button that starts the session with the accent. | The badge reads the brand and the accent marks the one action of the screen, through the new `accent` variant of the shared button. |
| **U-29** | `ThemedText` carried the type scale of the Turbo template: a `title` at 48 px and a `subtitle` at 32 px. | The roles of `ThemedText` are the roles of the specification. The former names survive as aliases, so no screen breaks. |
| **U-30** | The empty state had no action and the error state was a centered title. | The empty state takes a label and an action, and both primitives follow the contract of the Web. |
| **U-31** | The rows of the profile were bare `Pressable`s with a label and a `→` written as a text arrow. | The rows live in a panel and carry an icon of the Ionicons set and a real chevron. |
| **U-32** | The numbers of the dashboard were formatted with a template literal, so a Vietnamese reader got `1234` where the Web gives `1.234`. | The dashboard formats its numbers with `formatNumber` of `@aivo/i18n`. |

### 4.3 The primitives that were copied (2026-11-28)

The same shape was written again and again, in one screen and then in
another. The copies are now one primitive each.

| # | What it was | What it became |
| - | ----------- | --------------- |
| **U-33** | The `Metric` component was written three times in the Web app — the detail of a session, the streak and the weekly report — and once more in the Mobile app. The four copies were the same four lines of Tailwind and the same two styles. | `packages/ui/src/metric.tsx` holds the Web primitive and `apps/mobile/src/components/metric.tsx` holds the Mobile one. They keep the same contract. |
| **U-34** | The loading state and the failure state of a whole screen were written out in thirteen places: the same centered `<div>`, the same `<p>`, the same `max-w-md` wrapper. | `packages/ui/src/screen-state.tsx` holds `LoadingScreen` and `ErrorScreen`. The screens ask for a primitive and pass their own sentence. |

The failure state that replaces a whole screen opens a heading of level one.
The failure state that sits inside a screen keeps the level two of
`ErrorState`.

---

## 5. The verification that was performed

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

Verified on a physical iPhone 16 Pro Max (iOS 27.2.1)
    The app is built, installed and launched from the local Metro
    The bundle is fetched over the LAN from 192.168.47.131:8081
    The app starts without a runtime error
```

The focus ring deserves a note. `globals.css` defines `:focus-visible`
**outside** any cascade layer, while Tailwind v4 places its utilities inside
`@layer utilities`. An unlayered rule always beats a layered one, so the
`outline-none` utility of the inputs cannot remove the ring. This was
verified in the browser rather than assumed, and the defect that was
initially suspected was therefore removed from the backlog.

Every fix of the seventeen gaps carries a test that fails without it:

```text
packages/i18n/src/error-message.test.ts          the error-message layer
packages/i18n/src/format.test.ts                 the numbers of a locale
packages/i18n/src/short-date.test.ts             the axis of a locale
apps/web/src/features/navigation/landmarks.test.ts        the landmarks
apps/web/src/features/navigation/headings.test.tsx        the headings
apps/web/src/features/settings/theme-hydration.test.ts    the hydration
apps/web/src/features/landing/landing-colors.test.ts      the forbidden lime
apps/web/src/features/settings/settings-placement.test.ts the settings
apps/web/src/features/missions/missions-widget.error.test.tsx  the raw error
apps/mobile/src/features/navigation/home-actions.test.ts     the home actions
apps/mobile/src/features/navigation/tab-icons.test.ts        the tab icons
apps/mobile/src/constants/feature-scale.test.ts               the shared scale
apps/mobile/src/features/settings/brand-font.test.ts         the typeface
apps/mobile/src/features/settings/failure-message.test.ts    the sentence
apps/mobile/src/features/settings/raw-error.test.ts          the raw error
packages/ui/src/primitives.test.tsx                           the primitives
```

---

## 6. Related documents

- [`docs/features/branding/README.md`](../branding/README.md) — the colors, the logo, the tone
- [`docs/features/navigation/README.md`](../navigation/README.md) — the destinations and the routes
- [`docs/features/dashboard/README.md`](../dashboard/README.md) — the reference screen of the product
- [`docs/features/dark-mode-localization/README.md`](../dark-mode-localization/README.md) — the two modes and the two locales
- [`docs/plans/2026-11-15-ui-ux-gap-fixes.md`](../../plans/2026-11-15-ui-ux-gap-fixes.md) — the plan of the seventeen fixes
