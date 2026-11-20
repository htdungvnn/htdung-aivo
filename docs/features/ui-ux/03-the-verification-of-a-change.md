> [AIVO UI/UX Specification](README.md) · Part 3 of 3 · [← Previous](02-states.md)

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
[`docs/plans/2026-11-15-ui-ux-gap-fixes.md`](../../plans/2026-11-15-ui-ux-gap-fixes.md),
the plan of the Mobile run lives in
[`docs/plans/2026-11-15-mobile-ui-ux-optimization.md`](../../plans/2026-11-15-mobile-ui-ux-optimization.md),
and the record of the changes lives in
[`ui-ux-implementation.md`](implementation.md).

---

# 19. Related Documents

| Document | Covers |
| --- | --- |
| [`branding.md`](../branding/README.md) | The visual identity: the colors, the logo, the voice |
| [`navigation.md`](../navigation/README.md) | The destinations, the routes, the deep links |
| [`dark-mode-localization.md`](../dark-mode-localization/README.md) | The theme and the two locales |
| [`dashboard.md`](../dashboard/README.md) | The main product surface |
| [`onboarding.md`](../onboarding/README.md) | The first-run flow |
| [`auth.md`](../auth/README.md) | The authentication screens |
| [`landing-page.md`](../landing-page/README.md) | The marketing surface |
| [`daily-missions-streak.md`](../daily-missions-streak/README.md) | The missions and the streak visuals |
| [`coach-ai.md`](../coach-ai/README.md) | The coach and the live session |
| [`nutrition.md`](../nutrition/README.md) | The nutrition surfaces |
| [`analysis.md`](../analysis/README.md) | The analysis surfaces |
| [`weekly-report.md`](../weekly-report/README.md) | The report surfaces |
| [`subscription.md`](../subscription/README.md) | The subscription surfaces |

---

[AIVO UI/UX Specification](README.md) · Part 3 of 3 · [← Previous](02-states.md)
