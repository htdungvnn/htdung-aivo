# Plan: Adopt the AIVO navy + green palette

Date: 2026-11-14
Source of truth: `docs/features/branding.md` (§4 Color Palette)

Status: **done**. The palette is live in `packages/theme`, in both clients, in
the derived assets and in the brand document. The locked values are in §4.1 of
`docs/features/branding.md`; the tables below are the original target and are
kept as the record of the change.

## Goal

Replace the current deep-green canvas + lime accent with the navy + green
palette defined in `docs/features/branding.md`, in both clients, without
breaking any screen.

## Current state

| Token   | Dark      | Light     | Role                                    |
| ------- | --------- | --------- | --------------------------------------- |
| canvas  | `#0B1411`  | `#F7F8F3` | page background                         |
| brand   | `#8FD44E`  | `#173B32` | accent text / border / focus            |
| lime    | `#B7F34A`  | `#B7F34A` | loud accent, primary CTA background     |

The `lime` trio (`lime`, `limeSoft`, `limeInk`) is a **second accent** used
across ~40 call sites. It is not a duplicate of `brand`: it is the loud
background of the primary button.

## Target state

Per `docs/features/branding.md` §4.1:

| Token          | Dark      | Light     |
| -------------- | --------- | --------- |
| `canvas`       | `#0A1F36`  | `#F6F9F7` |
| `surface`      | `#102B45`  | `#FFFFFF` |
| `surfaceAlt`   | `#163A57`  | `#EEF4F1` |
| `brand`        | `#35C880`  | `#04693C` |
| `brandSurface` | `#05874B`  | `#04693C` |
| `brandHover`   | `#046B3B`  | `#035031` |
| `ink`          | `#E6EDF2`  | `#0F1D28` |
| `muted`        | `#A8BCC6`  | `#5A6B76` |
| `line`         | `#24425C`  | `#DCE6E1` |
| `mist`         | `#12303F`  | `#E3F4EC` |
| `lavender`     | `#221F33`  | `#EEEAFB` |
| `danger`       | `#F08A8A`  | `#C93A3A` |
| `onBrandSurface` | `#FFFFFF` | `#FFFFFF` |

The `lime` trio keeps its **role** (loud accent for the primary action) and
is renamed to `accent` / `accentSoft` / `accentInk`:

| Token       | Dark      | Light     |
| ----------- | --------- | --------- |
| `accent`    | `#3FD08A`  | `#05874B` |
| `accentSoft`| `#7FE3B0`  | `#7FD8A8` |
| `accentInk` | `#06281D`  | `#FFFFFF` |

## Files to change

### 1. `packages/theme/src/colors.ts`

- Replace both palettes with the target values.
- Rename `lime` → `accent`, `limeSoft` → `accentSoft`, `limeInk` → `accentInk`.
- Update the doc comments.

### 2. `packages/theme/src/index.test.ts`

- Update the hardcoded expectations.
- Add a contrast test: every text/background pair reaches WCAG AA (4.5) and
  the body pairs reach AAA (7).

### 3. `apps/web/app/globals.css`

- Update the `--aivo-*` variables of `:root` and `.dark`.
- Rename `--aivo-lime*` → `--aivo-accent*` and `--color-lime*` →
  `--color-accent*`.
- Update the shadow color (the current one is the old green ink `rgb(20 32 28)`).
- Update the two radial-gradient literals that hardcode the lime rgba.

### 4. `apps/web/src/**` — rename the token usages

`lime` → `accent`, `lime-ink` → `accent-ink`, `lime-soft` → `accent-soft`.
Files: `final-cta`, `product-preview`, `section`, `logo`, `ai-coach-section`,
`value-strip`, `missions-widget`, `coach-dashboard`, `nutrition-home`,
`scan-flow`, `nutrition-progress`, `analysis/charts/*`.

### 5. `apps/mobile/src/**` — rename the token usages

`colors.lime` → `colors.accent`, `colors.limeSoft` → `colors.accentSoft`,
`colors.limeInk` → `colors.accentInk`.

Files: `constants/theme.ts`, `features/analysis/theme.ts`,
`features/coach/theme.ts`, `features/dashboard/theme.ts`,
`features/nutrition/theme.ts`, `features/onboarding/theme.ts`,
plus the screens and charts that read them.

### 6. `apps/mobile/app.json`

- `expo-splash-screen` `backgroundColor` → `#0A1F36`.
- `expo.name` → `AIVO`.

### 7. Assets

Regenerate from the shared geometry of `packages/theme/src/mark.ts`: the app
icon, the splash icon, the Android adaptive icons and the favicon.

> Superseded: the assets were once cropped out of the master bitmap
> `docs/features/aivo-logo.png`. They are now rasterized from the shared
> geometry, so the icon of the home screen is the logo of the interface.

## Risks

| Risk                                              | Mitigation                                             |
| ------------------------------------------------- | ------------------------------------------------------ |
| `bg-brand text-lime-ink` in `value-strip.tsx`     | In the light theme this was `#173B32` on `#102E27` = **1.18 contrast** — an existing bug. The rename fixes it because the accent ink on the brand surface is now readable. |
| The lime was the loudest CTA; the green is dimmer | The new `accent` is `#3FD08A` in the dark theme and `#05874B` in the light theme, which keeps the white CTA text readable. |
| The `forest` role name in the mobile feature themes | Rename to `brand` for consistency with the web.  |
| The chart series colours become similar            | The charts use `brand` for the first series and `accent` for the rest. The new green pair is distinguishable by lightness. |

## Verification

```bash
pnpm --filter @aivo/theme test
pnpm check-types
pnpm lint
pnpm test
pnpm build
```
