# AIVO Navigation Implementation Plan

**Goal:** Build the navigation shell defined by `docs/features/navigation.md`: five primary destinations (Home, Plan, Coach, Progress, Profile) on Web and Mobile, the restructured route tree of §11, the deep-link return behaviour of §14/§17, the quick actions of §16, the navigation analytics of §22 and the accessibility rules of §21.

**Architecture:** The navigation is a *shell*, not a rewrite. The five destinations own the top of the tree; the feature screens that already exist keep their own code and are mounted underneath the new destinations. The information architecture lives in one shared module, `@aivo/navigation`, so the Web and the Mobile client render the same destinations, the same order and the same rules. Neither client computes navigation state: the shell reads the route, the API keeps owning every number.

**Tech Stack:** Next.js 16 (vinext) + Tailwind 4 (Web); Expo 58 + expo-router 58 (Mobile); `@aivo/i18n` for the copy; `lucide-react` (Web) and `@expo/vector-icons` Feather (Mobile) for the icons.

**Spec:** [`docs/features/navigation.md`](../features/navigation.md)

---

## Global Constraints

- The five primary destinations are **fixed**: Home, Plan, Coach, Progress, Profile. No feature may become a sixth tab. §1, §23.
- The information architecture MUST stay equivalent on Web and Mobile. §10.
- The navigation state MUST NOT be signalled by color alone; every active item carries an icon, a label and an active state. §21.
- The minimum touch target on Mobile is 44 × 44 px. §21.
- A deep link MUST return to its original destination after the authentication, never to Home. §14, §17.
- The navigation analytics MUST NOT contain sensitive health values. §22.
- The shell MUST NOT decide authentication, onboarding or authorization; it renders the screen of the API. §1 of `AGENTS.md`.
- The copy lives in `@aivo/i18n`, in Vietnamese and English. §19 of `analysis.md`.
- The onboarding MUST NOT show the primary navigation. §18.
- Every route that is not implemented yet answers with a *placeholder* screen, never with a 404 and never with a blank page.

---

## Review Focus

1. A user who follows a weekly-report deep link, signs in and comes back MUST land on the report, not on Home. §14.
2. The Web and the Mobile client MUST show the same five destinations in the same order with the same labels. §10.
3. An unauthenticated visitor who opens a protected destination MUST be sent to the sign-in and returned afterwards. §17.
4. The navigation state MUST survive a switch between two primary destinations. §19.
5. The navigation events MUST NOT carry a weight, a calorie or any other health value. §22.

---

## Task 1: The shared navigation contract (`packages/types`)

**Files:**
- Create: `packages/types/src/navigation.ts`
- Modify: `packages/types/src/index.ts`

**Interfaces:**
- Produces: `PrimaryDestination` (`"home" | "plan" | "coach" | "progress" | "profile"`), `NavigationSurface` (`"sidebar" | "rail" | "bottom"`), `NavigationEventName` (`"navigation_tab_opened" | "screen_viewed" | "quick_action_opened" | "quick_action_selected" | "deep_link_opened" | "navigation_back" | "coach_opened_from_context"`), `NavigationEvent`, `QuickActionId`, `QuickAction`.

The contract is the shared vocabulary of the navigation. It carries no runtime value, because the shared contracts of AIVO are types only.

---

## Task 2: The shared navigation module (`packages/navigation`)

**Files:**
- Create: `packages/navigation/package.json`
- Create: `packages/navigation/tsconfig.json`
- Create: `packages/navigation/eslint.config.mjs`
- Create: `packages/navigation/src/index.ts`
- Create: `packages/navigation/src/destinations.ts`
- Create: `packages/navigation/src/destinations.test.ts`
- Create: `packages/navigation/src/routes.ts`
- Create: `packages/navigation/src/routes.test.ts`
- Create: `packages/navigation/src/quick-actions.ts`
- Create: `packages/navigation/src/quick-actions.test.ts`
- Create: `packages/navigation/src/events.ts`
- Create: `packages/navigation/src/events.test.ts`

**Interfaces:**
- Produces:
  - `PRIMARY_DESTINATIONS: readonly PrimaryDestination[]` — the fixed order of §1.
  - `DESTINATION_METADATA: Record<PrimaryDestination, DestinationMetadata>` — the label key, the icon, the route and the question of §5–§9.
  - `resolveDestination(pathname: string): PrimaryDestination | null` — the destination that owns a path.
  - `resolveSurface(width: number): NavigationSurface` — the surface of §10 (768 / 1024 breakpoints).
  - `NAVIGATION_ROUTES` — the route tree of §11 as data.
  - `resolveNavigationRoute(pathname)` — the matched route and its parameters.
  - `QUICK_ACTIONS: readonly QuickAction[]` — the actions of §16.
  - `buildNavigationEvent(name, payload)` — the event of §22, with the sensitive values removed.

**Design notes:**
- The module is pure and has no React, no platform and no network dependency, so the Web and the Mobile client derive the same answer from the same input.
- The breakpoints of §10 live here and not in a media query, so the two clients agree on the surface.
- The event builder drops every key that is not a navigation concern. A test asserts that a payload carrying a health value is never emitted.

**Verification:** `pnpm --filter @aivo/navigation test` and `pnpm --filter @aivo/navigation check-types`.

---

## Task 3: The navigation copy (`packages/i18n`)

**Files:**
- Modify: `packages/i18n/src/dictionaries/nav.ts`
- Create: `packages/i18n/src/dictionaries/navigation.ts`
- Modify: `packages/i18n/src/dictionaries/index.ts`

**Interfaces:**
- Produces: the label of every destination, the label of every quick action, the label of the navigation landmark, the placeholder copy and the accessibility names.

The copy of the five destinations replaces the old `mobile.tabHome` / `mobile.tabExplore` labels. The old keys are removed, because the `Explore` tab disappears with the new information architecture.

---

## Task 4: The Web shell (`apps/web`)

**Files:**
- Create: `apps/web/src/features/navigation/primary-navigation.tsx`
- Create: `apps/web/src/features/navigation/primary-navigation.test.tsx`
- Create: `apps/web/src/features/navigation/app-shell.tsx`
- Create: `apps/web/src/features/navigation/app-shell.test.tsx`
- Create: `apps/web/src/features/navigation/quick-actions.tsx`
- Create: `apps/web/src/features/navigation/quick-actions.test.tsx`
- Create: `apps/web/src/features/navigation/use-navigation-events.ts`
- Create: `apps/web/src/features/navigation/navigation.module.css` (only if the Tailwind tokens are not enough)
- Modify: `apps/web/package.json` (add `lucide-react`)
- Modify: `apps/web/app/layout.tsx`
- Modify: `apps/web/app/app/page.tsx`
- Modify: `apps/web/app/analysis/page.tsx`
- Modify: `apps/web/app/coach/page.tsx`
- Modify: `apps/web/app/nutrition/page.tsx` and the nutrition sub-routes
- Create: the new routes of §11 that have a real screen

**Interfaces:**
- Produces: `AppShell`, `PrimaryNavigation`, `QuickActions`, `useNavigationEvents`.

**Design notes:**
- The shell renders a **sidebar** on the desktop, a **rail** on the tablet and a **bottom bar** on the mobile viewport, exactly as §10 asks. The choice is driven by `resolveSurface`, so the Web and the Mobile client agree.
- The sidebar shows the AIVO mark at the top, the five destinations, and the profile entry at the bottom — the layout of §10.
- The active destination is marked by a lime rail, the brand colour and a `aria-current="page"` attribute, never by color alone.
- The Coach destination uses the AIVO mark as its icon, per §4.
- The shell is a **client component** that reads the pathname; the screens stay server-friendly where they can.

---

## Task 5: The Mobile shell (`apps/mobile`)

**Files:**
- Create: `apps/mobile/src/features/navigation/primary-navigation.tsx`
- Create: `apps/mobile/src/features/navigation/quick-actions.tsx`
- Modify: `apps/mobile/src/components/app-tabs.tsx`
- Modify: `apps/mobile/src/components/app-tabs.web.tsx`
- Modify: `apps/mobile/src/app/_layout.tsx`
- Modify: `apps/mobile/src/app/(tabs)/_layout.tsx`
- Modify: `apps/mobile/src/app/(tabs)/index.tsx`
- Delete: `apps/mobile/src/app/(tabs)/explore.tsx`
- Create: the new route files of §11

**Interfaces:**
- Produces: the native tab bar with the five destinations and the AIVO mark as the Coach icon.

**Design notes:**
- The native tab bar is kept, because it is the platform-correct bottom navigation on iOS and Android. The `Explore` tab is replaced by `Plan`, `Coach`, `Progress` and `Profile`.
- The Coach tab uses the AIVO mark as a template image, so the system can tint it with the tab bar colour.
- Every tab is at least 44 × 44 px and carries an accessible name.
- The nested state of a destination is preserved by the native tab navigator, which keeps a stack per destination.

---

## Task 6: The route tree (`apps/web/app` and `apps/mobile/src/app`)

**Files:**
- Create: the routes of §11 that do not exist yet
- Modify: the routes that change path
- Create: the redirect aliases of the old paths

**Interfaces:**
- Produces: the routes of §11, plus the aliases `/app` → `/home` and `/nutrition/*` → `/plan/nutrition/*`.

**Design notes:**
- The old paths answer with a **permanent redirect** on the Web, so an old link and an old email keep working.
- The Mobile app keeps its old paths as thin routes that redirect with `Redirect`.
- A route whose feature is not implemented yet renders the **placeholder** screen, which explains what will live there and offers the closest working screen. It never renders a blank page and never throws.

---

## Task 7: The deep links and the return path (`apps/web` and `apps/mobile`)

**Files:**
- Create: `apps/web/src/features/auth/hooks/use-return-path.ts`
- Create: `apps/web/src/features/auth/hooks/use-return-path.test.ts`
- Modify: `apps/web/app/login/page.tsx`
- Modify: `apps/web/app/verify/page.tsx`
- Modify: `apps/web/src/features/landing/hooks/use-post-auth-redirect.ts`
- Create: `apps/mobile/src/features/navigation/deep-link.ts`
- Modify: `apps/mobile/src/app/auth/callback.tsx`
- Modify: `apps/mobile/src/app/(auth)/verify-otp.tsx`

**Interfaces:**
- Produces: `useReturnPath()` — the destination the user was trying to reach.

**Design notes:**
- The return path is carried in the `redirect` query of the sign-in screen and restored after the authentication.
- The destination is **validated against the allowlist of the API** before it is used, so a crafted `redirect` can never send a user to another origin. §7 of `07-security.mdc`.
- The OAuth start URL carries the same validated destination, so a provider sign-in also returns to the right screen.
- The Mobile deep link `aivo://progress/reports/weekly/:reportId` is mapped to the internal route of the same screen.

---

## Task 8: The navigation analytics (`packages/analytics`)

**Files:**
- Create: `packages/analytics/src/navigation.ts`
- Create: `packages/analytics/src/navigation.test.ts`
- Modify: `packages/analytics/src/index.ts`

**Interfaces:**
- Produces: `buildNavigationEvent(name, payload)` — the payload of §22, validated and stripped.

**Design notes:**
- The events are **purely descriptive**: the destination, the surface and the source. They never carry a weight, a calorie, a score or any other health value.
- The builder drops an unknown key instead of passing it through, so a careless caller cannot leak a health value into the analytics.

---

## Task 9: The documentation

**Files:**
- Create: `docs/features/navigation-implementation.md`
- Modify: `docs/features/navigation.md` (only if an implementation note has to be added)

The implementation document records where every part of the specification lives, the decisions that were taken and the deviations that were accepted.

---

## Verification

```bash
pnpm --filter @aivo/navigation test
pnpm --filter @aivo/analytics test
pnpm --filter @aivo/i18n test
pnpm --filter web test
pnpm --filter mobile test
pnpm check-types
pnpm lint
pnpm build
```

The browser suite is extended with `apps/web/e2e/navigation.spec.ts`, which verifies the five destinations, the deep-link return, the placeholder route and the keyboard navigation.

### The result of the verification

| Check | Result |
| --- | --- |
| `pnpm --filter @aivo/navigation check-types` | passes |
| `pnpm --filter @aivo/navigation lint` | passes |
| `pnpm --filter @aivo/navigation test` | 38 tests pass |
| `pnpm --filter web check-types` | passes |
| `pnpm --filter web lint` | passes |
| `pnpm --filter web test` | 141 tests pass |
| `pnpm --filter web build` | the whole route table builds |
| `pnpm --filter web exec playwright test` | 75 tests pass |
| `pnpm --filter mobile check-types` | passes |
| `pnpm --filter mobile lint` | passes |
| `pnpm --filter mobile test` | 166 tests pass |
| `expo export --platform ios` | the bundle builds |

The only failing check of the workspace is `pnpm --filter @aivo/theme test`,
which fails on the uncommitted changes of the branding work. It is unrelated to
the navigation.

### The decisions that were taken

- The icons of the mobile tab bar are template images drawn by
  `scripts/generate-tab-icons.mjs`, because the native tab bar recolours them
  and `NativeTabs` does not accept a vector icon on every platform.
- The event builder lives in `@aivo/navigation` and not in `@aivo/analytics`,
  because the rule about the health data belongs to the navigation and the
  analytics package holds the formulas of the product.
- The return path of the mobile app is captured by the root navigator, because
  the router has already replaced the route by the time the sign-in screen
  opens.

---

## Out of Scope

- The content of the destinations that have no feature yet. The shell routes them; the features fill them later.
- The weekly report feature itself. The route and the deep link exist; the report is a separate feature.
- The Apple Health and Health Connect integrations.
- The API. No endpoint is added by this plan.
