# 2026-11-15 Mobile UI/UX Optimization

The audit of the shipped Mobile client, on the physical iPhone and in the
code, found that the interface works but does not read as one designed
system. This plan lists the gaps and the changes that close them.

## 1. The Problems

The Web client was audited and closed in the previous passes. The Mobile
client was not. These are the gaps found on the running app.

### M-01 — The signed-in screens have no back button

Every layout of the signed-in area sets `headerShown: false`, and no screen
renders a back affordance of its own. A user who opens
`/profile/settings` from the profile has no way back to the profile except
the tab bar or the iOS edge swipe. The screens that need it most are the
sub-screens of a destination: the settings, the subscription, the appearance,
the language.

**Closed by:** a shared `ScreenHeader` primitive that owns the back
affordance, the title and the eyebrow of a screen, mounted by every
sub-screen of a destination.

### M-02 — The Home screen shows the brand mark and the title of the dashboard twice

`apps/mobile/src/app/(tabs)/home/index.tsx` renders `AnimatedIcon`, then the
title `dashboard.title`. The `DashboardContent` it embeds renders the eyebrow
`mobile.dashboard.title` and the very same title `dashboard.title` again. The
user reads "Bảng điều khiển" twice, under a large animated logo, before any
number.

**Closed by:** the Home screen keeps the mark and the greeting, and stops
rendering the title that the dashboard owns. The dashboard keeps its title
for the screens that show it alone.

### M-03 — The Plan destination is an empty shell

`/plan` renders a title and a sentence. The route tree of the Plan already
has `/plan/today`, `/plan/week`, `/plan/workout`, `/plan/nutrition`,
`/plan/calendar` and `/plan/missions`, and every one of them is implemented,
but the destination entry points nowhere. The screen that answers "what
should I do?" — the question of the destination — shows nothing.

**Closed by:** the Plan destination shows the plan of the day, with the
schedule of the day as its content and the other sections one tap away.

### M-04 — There is no shared button on Mobile

The Web client has `Button` of `@aivo/ui` with `primary`, `secondary` and
`ghost` variants. The Mobile client has `AuthButton` — a component named
after the sign-in screen, used for the sign-in screen, and reused as the
primary CTA of the Home screen and of the coach. Every other screen builds
its own `Pressable` with its own radius, its own padding and its own height.
The result is that a button on the schedule looks different from a button on
the dashboard, and neither matches the Web.

**Closed by:** a `Button` primitive of `apps/mobile/src/components/` that
holds the three variants of the Web contract, the touch target and the
pressed and disabled states. `AuthButton` keeps its own contract, because it
carries a loading state and a provider icon.

### M-05 — The surfaces of the Mobile app do not read as one system

The radius of a surface is chosen per screen: `ScheduleRadius.xl` (24),
`CoachRadius.md` (16), `DashboardRadius.lg` (16), `FeatureRadius.xl` (24),
and a hand-written `borderRadius: 40` on the animated mark. A panel, a card
and a metric tile are the same shape in one screen and a different shape in
the next.

**Closed by:** the shared scale of `feature-scale.ts` decides the radius, and
the shared `Panel` primitive draws every section of every screen. The
hand-written radius of the mark moves to the scale.

### M-06 — The type scale of the Mobile app is not the type scale of the product

The specification defines the Mobile roles: display 34–40, title 28–32,
heading 22–26, subheading 18, body 16, small 14, caption 12, metric 26–32.
The app uses 48 (the `ThemedText` title of the Turbo template), 40, 34, 30,
28, 22, 20, 18, 17, 16, 15, 14, 13, 12, 11, 10 and 9 values. Thirty-one of
the usages are 13 px and ten are 11 px, which the specification forbids:
"body text is never below 14 px".

**Closed by:** a `Typography` table of `apps/mobile/src/constants/` that
holds the roles of the specification, and the screens read the roles instead
of a raw size. The 11 px and 13 px usages of body copy move to 12 px and
14 px.

### M-07 — The color of a surface is hardcoded in six places

The theme owns the palette, but `#F08A8A`, `#FFFFFF` and `#000000` are
written into the styles of the profile, the schedule, the coach session and
the summary. The danger color of the light theme is `#C93A3A`, so the
sign-out of the profile keeps the dark-theme red in the light theme, and the
white text of a button ignores the theme.

**Closed by:** the hardcoded colors are replaced by the tokens of the
palette. The sign-out reads `colors.danger`, and the text on a brand surface
reads `colors.onBrandSurface`.

### M-08 — The accent marks more than one action

The accent rule of the specification: "the accent marks exactly one action
per screen". The coach home paints its start button with `colors.accent`
while the readiness badge also wears `colors.accent`, and the dashboard
paints its progress fill and its period selector with the brand. Two accent
elements on the coach home.

**Closed by:** the accent marks the primary action of a screen. The badge of
the readiness reads the brand, and the dashboard keeps the brand for the
values and the accent for the one action.

### M-09 — The `ThemedText` component carries the type scale of the Turbo template

`ThemedText` offers `title` at 48 px and `subtitle` at 32 px. Those are the
two roles the template shipped with, not the roles of AIVO. The Home screen
and the Profile destination both render a 48 px title, which is the display
size of the Web and far too large for a phone.

**Closed by:** the roles of `ThemedText` become the roles of the
specification, and the screens that need a display size ask for it by name.

### M-10 — The empty state and the error state do not offer a way out

The `ErrorState` primitive of the Mobile client is a centered title with an
optional retry. The `EmptyState` is a centered title with no action at all.
The specification requires that the empty state "invites an action" and
that "no dead end exists".

**Closed by:** the `EmptyState` takes a primary action, and both primitives
follow the Web contract.

### M-11 — The mobile home screen buries the primary action and the profile
rows are a stack of bare text

The Home screen puts the coach and the settings in a row of two `AuthButton`s
above the dashboard, which is acceptable. The Profile destination is worse:
its three rows are `Pressable`s with a label and a `→`, with no surface, no
icon and no separation. The rows read as a list of links rather than a
settings list, and the chevron is a text arrow rather than an icon.

**Closed by:** the profile rows become rows of a panel, with an icon, a
label and a real chevron.

### M-12 — The dashboard numbers are formatted with a template literal

`apps/mobile/src/features/dashboard/screens/dashboard-screen.tsx` writes
`` `${today.activity.steps}` ``, `` `${Math.round(...)} kcal` `` and
`` `${Math.round(... * 100)}%` ``. A Vietnamese reader gets `1234` where the
Web gives `1.234`. The gap `U-06` was closed on the Web and left open on
Mobile.

**Closed by:** the numbers of the Mobile app use `formatNumber` of
`@aivo/i18n`.

## 2. The Changes

| # | Change | Files |
| --- | --- | --- |
| M-01 | The shared `ScreenHeader` with a back affordance | `apps/mobile/src/components/screen-header.tsx` (new), every sub-screen of a destination |
| M-02 | The Home screen stops repeating the title of the dashboard | `apps/mobile/src/app/(tabs)/home/index.tsx` |
| M-03 | The Plan destination shows the plan of the day | `apps/mobile/src/app/(tabs)/plan/index.tsx` |
| M-04 | The shared `Button` primitive | `apps/mobile/src/components/button.tsx` (new) |
| M-05 | The radius of the surfaces comes from the scale | `apps/mobile/src/constants/feature-scale.ts`, the screens that hand-write a radius |
| M-06 | The `Typography` table of the roles of the specification | `apps/mobile/src/constants/typography.ts` (new), the screens that use a raw size |
| M-07 | The hardcoded colors are replaced by the tokens | `apps/mobile/src/app/(tabs)/profile/index.tsx`, `apps/mobile/src/features/schedule/screens/schedule-today-screen.tsx`, `apps/mobile/src/features/coach/screens/*` |
| M-08 | The accent marks exactly one action | `apps/mobile/src/features/coach/screens/coach-home-screen.tsx` |
| M-09 | The roles of `ThemedText` are the roles of the specification | `apps/mobile/src/components/themed-text.tsx` |
| M-10 | The empty state invites an action | `apps/mobile/src/components/empty-state.tsx` |
| M-11 | The profile rows become rows of a panel | `apps/mobile/src/app/(tabs)/profile/index.tsx` |
| M-12 | The numbers use `formatNumber` | `apps/mobile/src/features/dashboard/screens/dashboard-screen.tsx` |

## 3. The Verification

```bash
pnpm --filter mobile check-types
pnpm --filter mobile lint
pnpm --filter mobile test
pnpm check-types
pnpm lint
pnpm test
```

Then the physical iPhone: the app is installed and Metro serves the bundle
over the LAN, so a reload on the device shows the result. A screenshot is
taken with `xcrun devicectl device capture screenshot`.

## 4. The Assumption

The audit reads the Mobile client against the design system of
`docs/features/ui-ux.md` and against the Web client, which was the audited
reference. The specification defines the Mobile roles of the type scale, the
accent rule and the shared primitives, so the changes follow it. The visual
direction of AIVO — the navy canvas, the green brand, the mint accent — is
preserved; only the execution changes.
