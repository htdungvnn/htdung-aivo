# The Navigation of AIVO — Implementation

This document describes how the navigation of `docs/features/navigation/README.md` is
built in the repository: which package owns which decision, where the routes
live and which behaviour is verified by a test.

The specification remains the source of truth. This document only explains
the shape of the implementation.

---

## 1. The Layers

The navigation is built in three layers. Every layer only knows the layer
below it, so the business rules live in one place.

| Layer | Location | Responsibility |
| --- | --- | --- |
| Contracts | `packages/types/src/navigation.ts` | The names of the destinations, the events and the payloads. |
| Domain | `packages/navigation` | The destinations, the routes, the quick actions and the events. |
| Apps | `apps/web`, `apps/mobile` | The rendering of the navigation and the navigation of the screens. |

The `packages/navigation` package is pure: it has no React, no framework and
no network. Every function in it is testable without a browser and without a
device.

---

## 2. The Destinations

`packages/navigation/src/destinations.ts` owns the six destinations and the
question every one of them answers.

```text
home     What matters today?
plan     What should I do?
coach    What should I do and why?
meals    What should I eat today?
progress Am I getting better?
profile  How is AIVO configured for me?
```

`resolveSurface(width)` answers with the surface a screen of that width
renders the navigation on.

| Width | Surface | Web | Mobile |
| --- | --- | --- | --- |
| `< 768px` | `bottom` | Bottom bar | Bottom bar |
| `768px – 1024px` | `rail` | Navigation rail | — |
| `> 1024px` | `sidebar` | Sidebar | — |

`resolveDestination(pathname)` answers with the destination a route belongs
to. A nested route belongs to its destination, so `/plan/nutrition/scan`
belongs to `plan` and `/progress/reports/weekly/42` belongs to `progress`.
A route outside the app belongs to no destination.

---

## 3. The Routes

`packages/navigation/src/routes.ts` owns the route table and the matching.

```text
/home
/home/missions
/home/streak
/plan
/plan/today
/plan/calendar
/plan/schedule/preferences
/plan/workout
/plan/workout/history
/plan/workout/:workoutId
/plan/workout/:workoutId/start
/plan/workout/session/:sessionId
/plan/nutrition
/plan/nutrition/today
/plan/nutrition/meals
/plan/nutrition/meal-plan
/plan/nutrition/log
/plan/nutrition/history
/plan/nutrition/capture
/plan/missions
/plan/week
/coach
/coach/chat
/coach/chat/new
/coach/chat/:conversationId
/coach/history
/coach/guide
/coach/analysis
/coach/analysis/:dimension
/coach/reports
/coach/reports/preferences
/coach/reports/weekly/:reportId
/coach/streak
/meals
/meals/plan
/progress
/progress/analysis
/progress/analysis/:dimension
/progress/goals
/progress/streak
/progress/achievements
/progress/records
/progress/reports
/progress/reports/preferences
/progress/reports/weekly/:reportId
/profile
/profile/personal
/profile/body
/profile/goals
/profile/preferences
/profile/integrations
/profile/notifications
/profile/notifications/report
/profile/appearance
/profile/language
/profile/email
/profile/privacy
/profile/support
/profile/subscription
/profile/referral
/user-info
```

Every route carries a `placeholder` flag. A route whose feature is not
implemented yet keeps the flag `true`, and both clients answer it with the
placeholder screen instead of a 404, so a deep link never leads nowhere.

At the time of writing, 54 of the 61 routes are implemented and 7 are
placeholders.

| Placeholder route | Why it is a placeholder |
| --- | --- |
| `/plan/workout` | The catalog of the workouts is not built yet. |
| `/plan/workout/:workoutId` | The detail of a workout is not built yet. |
| `/plan/workout/:workoutId/start` | The live session is not built yet. |
| `/plan/nutrition/today` | The diary of the day is shown under the Plan. |
| `/plan/nutrition/meals` | The list of the meals is shown under the Plan. |
| `/plan/nutrition/capture` | The scan of a meal is not built yet. |
| `/profile/support` | The support page is not built yet. |

The missions live under the Home destination, because they are a part of the
Home and not of the Plan. The former address `/plan/missions` redirects to
`/home/missions` on both clients, so a shared link keeps working.

`matchRoute(pathname)` answers with the route and the destination of a path.
`resolveNavigationRoute(pathname)` is the function the apps use: it never
throws and never answers with a route the app does not own.

### The Web

The signed-in area lives under `apps/web/app/(app)`. The group keeps the
guard in one place, so the session and the onboarding are checked once and
not once per screen.

```text
apps/web/app/(app)/layout.tsx      the guard and the shell
apps/web/app/(app)/home/           the Home destination
apps/web/app/(app)/plan/           the Plan destination
apps/web/app/(app)/coach/          the Coach destination
apps/web/app/(app)/progress/       the Progress destination
apps/web/app/(app)/profile/        the Profile destination
```

The old paths answer with a permanent redirect, so a bookmark or a shared
link keeps working.

| Old path | New path |
| --- | --- |
| `/app` | `/home` |
| `/analysis` | `/progress` |
| `/nutrition` | `/plan/nutrition` |
| `/nutrition/scan` | `/plan/nutrition/scan` |
| `/nutrition/recommendations` | `/plan/nutrition/recommendations` |
| `/nutrition/meal-plan` | `/plan/nutrition/meal-plan` |

The Mobile app moved the analysis, the reports and the streak of the
Progress into the assistant, so those addresses live under `/coach` there.
The Web app keeps its six destinations, so the same addresses answer with a
permanent redirect to the Progress destination. A link of the Mobile app
therefore keeps working in the browser.

| Mobile address | Web address |
| --- | --- |
| `/coach/analysis` | `/progress/analysis` |
| `/coach/analysis/:dimension` | `/progress/analysis/:dimension` |
| `/coach/reports` | `/progress/reports/weekly` |
| `/coach/reports/preferences` | `/progress/reports/preferences` |
| `/coach/reports/weekly/:reportId` | `/progress/reports/weekly/:reportId` |
| `/coach/streak` | `/progress/streak` |
| `/meals/plan` | `/plan/nutrition/meal-plan` |
| `/profile/notifications/report` | `/progress/reports/preferences` |

Every route of the shared tree answers on the Web.
`apps/web/src/features/navigation/routes.test.ts` reads the files of the
`app` folder and compares them with `NAVIGATION_ROUTES`, so a route that
the Web app does not answer fails the test instead of becoming a 404.

### The Mobile

The signed-in area lives under `apps/mobile/src/app/(tabs)`. Every
destination is a route of its own, so a deep link can name a screen.

```text
apps/mobile/src/app/(tabs)/index.tsx       the entry, it opens the Home
apps/mobile/src/app/(tabs)/home.tsx        the Home destination
apps/mobile/src/app/(tabs)/plan/           the Plan destination
apps/mobile/src/app/(tabs)/plan/nutrition/ the nutrition screens
apps/mobile/src/app/(tabs)/coach/          the Coach destination
apps/mobile/src/app/(tabs)/progress/       the Progress destination
apps/mobile/src/app/(tabs)/profile/        the Profile destination
```

The tab bar of the mobile app is native: `NativeTabs` on iOS and on Android,
the tabs of Expo Router on the web. The native bar keeps a navigation stack
per destination, so the state of a destination survives a switch. On a phone
the native bar stays hidden and the navigation the user sees is a floating
pill that hides itself when the screen is quiet.

---

## 4. The Shell

### The Web

`apps/web/src/features/navigation/app-shell.tsx` renders the navigation of the
current surface.

```text
surface = sidebar   a fixed sidebar on the left
surface = rail      a narrow rail on the left
surface = bottom    a bar at the bottom
```

The shell also carries the skip link and the quick actions. The skip link is
the first element of the page and is invisible until it is focused, so a
keyboard user can jump straight to the content.

`apps/web/src/features/navigation/primary-navigation.tsx` renders the six
destinations. The icons come from `lucide-react`; the Coach destination
carries the AIVO mark, because the coach is the face of the product.

### The Mobile

`apps/mobile/src/components/app-tabs.tsx` carries the six destinations. The
five generic destinations use a vector symbol: an SF Symbol on iOS and a
Material Symbol on Android. The native tab bar recolours the symbol for the
active and the inactive tab, and the navigation of the app is drawn the same
way as the navigation of the Web app.

The symbols live in `apps/mobile/src/features/navigation/tab-icons.ts`. The
values are declared with `as const`, so the compiler checks every symbol name
against the catalogue of the platform and a typo never reaches a device.

| Destination | SF Symbol | Material Symbol |
| --- | --- | --- |
| Home | `house` / `house.fill` | `home` / `home_filled` |
| Plan | `calendar` | `calendar_month` |
| Progress | `chart.bar.xaxis` / `chart.bar.fill` | `monitoring` |
| Profile | `person` / `person.fill` | `person_outline` / `person` |

The Coach destination is the only one that keeps a file: it carries the AIVO
mark, because the coach is the face of the product.

```bash
node scripts/generate-aivo-mark.mjs
```

The mark ships at the three scales of the platform: 24, 48 and 72 pixels.

### The Floating Bar

The navigation the user sees on a phone is a floating pill, not the native
bar. `apps/mobile/src/components/floating-tab-bar.tsx` renders it.

The native bar of `NativeTabs` stays mounted and hidden (`hidden` on the
`NativeTabs` element), because it owns the navigation stack of every
destination: the state of a destination survives a switch to another one. The
floating bar only draws the destinations and moves the user between them.

The pill follows the design of the "Bottom Navigation Component" of the Stitch
project `htdung-aivo`: a rounded bar of 22 points, a hairline border, and an
active destination that carries a small emerald pill with a border and a
brighter icon.

The bar hides itself when the screen is quiet. It disappears 3500 ms after the
last interaction and comes back on the next touch of the screen, wherever that
touch lands. A new screen is a new moment: the bar comes back and starts
counting again, so the user always finds the navigation where they expect it.

| Concern | Where |
| --- | --- |
| The animation of the bar | `react-native-reanimated`, on the UI thread, so the bar never stutters |
| The countdown | A timer of 3500 ms, restarted on every touch |
| The wake | `onTouchStart` and `onTouchMove` on the area of the layout that holds the screens |
| The wake on a new screen | `usePathname` of the bar, so a new route restarts the countdown |
| The pointer events | `useAnimatedReaction` brings the visibility back to React, so a hidden bar catches no touch |
| The screen that fills the screen | `TabBarContext`, which already hid the native bar, now hides the floating one too |

The bar floats over the content, so every scroll view of the app leaves room
for it: `BottomTabInset` of `apps/mobile/src/constants/theme.ts` holds that
room.

A hidden bar stops catching touches. The animation runs on the UI thread, so
the visibility comes back to React over `runOnJS`: an invisible bar that still
caught touches would steal the taps of the content behind it and move the
screen without the user seeing why.

The destinations live in
`apps/mobile/src/features/navigation/floating-destinations.ts`, apart from the
component, so a test can read them without rendering anything.

The web build keeps the tabs of Expo Router, which live in the document and
cannot float over the content, so `floating-tab-bar.web.tsx` renders nothing.

---

## 5. The Quick Actions

`packages/navigation/src/quick-actions.ts` owns the actions.

| Action | Route |
| --- | --- |
| `start_workout` | `/plan/workout` |
| `log_food` | `/plan/nutrition/log` |
| `capture_food` | `/plan/nutrition/capture` |
| `log_weight` | `/profile/personal` |
| `ask_aivo` | `/coach` |

The quick actions are a launcher in the shell, not a sixth destination. They
give fast access to the tasks a user does every day without growing the
navigation.

---

## 6. The Deep Links

A deep link into a protected screen must not send the user to the home
screen after the sign-in.

### The Web

`apps/web/src/features/auth/hooks/use-return-path.ts` owns the return path.
The path is checked against the destinations of the app before it is used, so
a crafted link can never send the app to a route it does not own.

The path is kept in `sessionStorage`, so a provider sign-in and a one-time
code both return the user to the screen they were on. The server side
allowlist of the redirects only knows the origins, so the path never travels
through the provider.

### The Mobile

`apps/mobile/src/features/auth/return-path.ts` owns the same rules. The
storage is injected, so the module works the same in the app and in a test.
`apps/mobile/src/features/auth/hooks/use-return-path.ts` connects it to the
storage of the app.

The path is captured by the root navigator while it is still the current one,
before the guard sends the user to the sign-in screen.

---

## 7. The Analytics

`packages/navigation/src/events.ts` owns the events of the navigation.

```text
navigation_tab_opened
screen_viewed
quick_action_opened
quick_action_selected
deep_link_opened
navigation_back
coach_opened_from_context
```

`buildNavigationEvent` drops every property that is not a navigation
concern. A weight, a calorie, a score and a streak never travel with a
navigation event, so the builder is the single place where that rule is
enforced.

The apps report the events through a sink that can be replaced, so the
navigation never depends on an analytics library.

```text
apps/web/src/features/navigation/navigation-events.tsx
apps/mobile/src/features/navigation/navigation-events.ts
```

---

## 8. The Accessibility

The active destination is never marked by color alone: it carries the icon,
the label and an indicator, and the link of the current destination carries
`aria-current="page"`.

The navigation itself is a landmark with the name `navigation.primary`, so a
screen reader can jump to it.

The touch target of a destination is at least 44 × 44 pixels, so the
destinations are reachable with a thumb on a phone.

---

## 9. The Tests

| Suite | Covers |
| --- | --- |
| `packages/navigation/src/*.test.ts` | The destinations, the routes, the quick actions and the events. |
| `apps/web/src/features/navigation/*.test.tsx` | The rendering of the navigation, the active state and the quick actions. |
| `apps/web/src/features/auth/hooks/use-return-path.test.ts` | The allowlist of the return path. |
| `apps/web/e2e/navigation.spec.ts` | The six destinations, the redirects of the old paths and the skip link. |
| `apps/mobile/src/features/auth/return-path.test.ts` | The allowlist of the return path. |
| `apps/mobile/src/constants/screen-layout.test.ts` | The breakpoints that keep a row inside the screen. |

---

## 10. The Sixth Destination

The meal plan became a destination of its own, because planning the meals of
the day is an intent of its own: the user does not look for it under the
plan of the day, they look for it to decide what they eat.

The change touched the layers of the navigation in the order of the
dependency:

| Layer | Change |
| --- | --- |
| `packages/types/src/navigation.ts` | `PrimaryDestination` gained `meals`. |
| `packages/navigation/src/destinations.ts` | The list, the metadata and the prefix of the destination. |
| `packages/i18n/src/dictionaries/navigation.ts` | The label and the question of the destination. |
| `apps/web/src/features/navigation/primary-navigation.tsx` | The Lucide icon of the destination. |
| `apps/web/app/(app)/meals/page.tsx` | The route of the destination. |
| `apps/mobile/src/components/app-tabs.tsx` | The trigger of the tab. |
| `apps/mobile/src/features/navigation/tab-icons.ts` | The SF Symbol and the Material Symbol of the tab. |
| `apps/mobile/src/app/(tabs)/meals/` | The route of the destination. |

The Coach tab now lands on the chat, and the workout session moved under the
Plan tab: a workout of the day is a plan, and a question is what the coach
answers.

The streak of the day moved from the home screen to the Plan tab. The widget
of the missions keeps the goal and the list of the missions; the streak is a
card of its own, `apps/mobile/src/features/missions/components/streak-card.tsx`.

The logo of the app does not paint itself over the whole screen while the app
loads any more. The native splash screen already carries the mark, and the
second overlay only delayed the first frame of the interface.

---

## 10.1 Deviation: five tabs on Mobile (2026-11-17)

Section 4 of the specification asks for six bottom destinations. On iOS a
sixth tab is folded into a system "More" tab: the Progress and the Profile
were hidden behind a list labelled in English. At the request of the product
owner the Mobile app now carries five tabs.

| Before | After (Mobile only) |
| --- | --- |
| Home, Plan, Coach, Meals, Progress, Profile | Home, Plan, Trợ lý AI, Meals, Cài đặt |
| `/progress` | `/coach/analysis`, the "Phân tích" view of the assistant |
| `/progress/analysis/:dimension` | `/coach/analysis/:dimension` |
| `/progress/reports`, `/preferences`, `/weekly/:reportId` | `/coach/reports/...` |
| `/progress/streak` | `/coach/streak` |
| Profile tab, person icon | "Cài đặt" tab, gear icon |

- The assistant opens with a switch between "Trò chuyện" and "Phân tích"
  (`apps/mobile/src/features/coach/assistant/components/assistant-header.tsx`).
- Every `/progress/...` address still works: `apps/mobile/src/app/progress/`
  redirects to the new routes, so the link of the weekly report email opens
  the report.
- The Web client keeps its six destinations; `packages/navigation` keeps the
  `/progress` routes and gained the `/coach/analysis` routes.
- The Home lost its two buttons (the coach and the settings) and the dashboard
  lost the "what to do next" section and the steps, which AIVO has no source
  for (`stepsTracked` is always `false`). The API contract is unchanged.

`apps/mobile/src/features/navigation/five-tabs.test.ts` keeps the tab bar and
the redirects.

## 10.2 Web parity of the Plan and the Progress (2026-11-17)

- `/plan` is a real page: the missions of the day and the list of
  `apps/web/src/features/navigation/plan-sections.ts` (today, week, calendar,
  missions, nutrition, schedule preferences). The workout stays out of the Web
  list, because the session by camera is a Mobile feature; `/plan/workout*`
  remain placeholders.
- `/plan/missions` shows the missions widget and a link to the streak. The
  missions moved to `/home/missions` in 10.4, and the old address redirects
  there.
- `/progress/goals`, `/progress/records` and `/progress/achievements` were
  placeholders. They now redirect (temporary, `redirect()`) to
  `/profile/goals`, `/progress` and `/progress/streak`. Their routes stay in
  the table with `placeholder: false`, so an old link still resolves.
- The Home tabs are links (`apps/web/src/features/navigation/page-tabs.tsx`),
  sticky at the top, with the view in the query string, as on Mobile.
- The Web profile has a sign-out button (`POST /auth/logout`, then
  `/login`); it used to exist on Mobile only.

## 10.3 Motion of the Mobile navigation (2026-11-17)

Implemented with the `expo-animation` skill. The values live in
`apps/mobile/src/features/navigation/motion.ts`; `motion.test.ts` keeps them.

| Change | Motion | Why |
| --- | --- | --- |
| A page deeper in a destination | the native push of the platform (`animation: "default"`), a fade with reduced motion | the platform transition keeps the back gesture |
| Sign-in, onboarding and signed-in area replacing each other | native fade (`flowScreenOptions`) | flows are not deeper than each other |
| Chat ↔ Analysis of the assistant | native fade, 200 ms (`peerScreenOptions`) | peers never slide |
| A destination of the tab bar gains focus | its content fades in, 180 ms, opacity only (`FocusFade`) | the native bar switches instantly; the fade softens the cut. It listens to the focus of the destination stack, so coming back from a sub page never fades again |
| A tab of a page (Hôm nay / Lịch sử, Kế hoạch / Tập luyện, Meals) | the selected pill slides, 250 ms ease-in-out, with a selection haptic; the new view fades in, 180 ms (`ViewFade`) | the eye follows the change |

The tab bar itself never slides: the destinations are peers. Every animation
runs on the UI thread with Reanimated and respects the reduced-motion setting
of the system. On the Home and the Meals the fade lives inside the dashboard
and the meal panel, so a change of tab never mounts them again (which would
read the server again and forget the period or the meal setup).

The panels of the Home were narrower than the panels of the other pages: the
dashboard padded itself inside a page that already pads its content.
`DashboardContent` no longer pads itself (`page-width.test.ts`).

---

## 10.4 The missions moved to the Home (2026-11-24)

The missions are a part of the Home and not of the Plan, so the canonical
address became `/home/missions`.

| Change | Where |
| --- | --- |
| The screen of the missions | `apps/web/app/(app)/home/missions/page.tsx`, `apps/mobile/src/app/(tabs)/home/missions/index.tsx` |
| The old address | a redirect on both clients: `apps/web/app/(app)/plan/missions/page.tsx` and `apps/mobile/src/app/(tabs)/plan/missions/index.tsx` |
| The route table | `packages/navigation/src/routes.ts`: `/home/missions` is no longer a placeholder, and `/plan/missions` points at the `home` destination |
| The rows of the Plan | `PLAN_SECTIONS` of both clients open `/home/missions` |
| The next action of the Home | `NEXT_ACTION_PATHS.missions` of `packages/analytics` opens `/home/missions` |

The redirect is temporary, so the old address stays free for a later screen
and never shows an empty page.

---

## 10.5 The information of the user (2026-11-24)

Everything AIVO knows about the body and the health of the user lives on a
page of its own: `/user-info`. The page shows the goal, the target weight,
the age, the physiological profile, the height, the weight and the daily
target, and every row carries the screen that edits it.

The page belongs to no destination. It opens from the button at the top right
of every page that carries a row of tabs, so the user finds it in the same
place on the Home, the Plan, the Meals and the AI assistant.

| Change | Where |
| --- | --- |
| The button | `apps/mobile/src/components/user-info-button.tsx` |
| The header that carries it | `apps/mobile/src/components/page-tabs-header.tsx`: the header is a row now, and the tabs take the rest of the line |
| The screen on Mobile | `apps/mobile/src/app/user-info.tsx`, `apps/mobile/src/features/profile/screens/user-info-screen.tsx` |
| The screen on the Web | `apps/web/app/(app)/user-info/page.tsx`, `apps/web/src/features/profile/user-info-screen.tsx` |
| The rows | `packages/settings-content/src/user-info.ts`: `USER_INFO_FIELDS` is the single source of truth |
| The route table | `packages/navigation/src/routes.ts`: `/user-info` belongs to the `profile` destination |

On Mobile the screen lives in the **root stack** and not in the stack of a
destination. A screen of a destination would move the indicator of the tab
bar when the user opens it, and the user would come back to another tab than
the one they left. A screen of the root stack is pushed above the tab bar, so
the tab they came from is still the one they return to.

The data of the body and of the goals of the user left the tab of the
profile: `PROFILE_SECTIONS` of `packages/settings-content` holds only the
settings of the app and of the account. The tab still opens the page of the
information of the user, so the data is one press away from the settings
too.

---

## 10.6 The theme of the settings (2026-11-24)

The settings of the app and the information of the user carry the deep
forest field of the brand, the same direction as the Home page, the Plan page
and the landing page. The Stitch screens that define this theme are the
"Cài đặt (Tối ưu đồng bộ)" and the "Thông tin của bạn (Hồ sơ & Mục
tiêu)" of the project `htdung-aivo`.

The palette is **not** a new one. It is the forest palette of `@aivo/theme`
(`homePaletteFor`), extended with the three roles the settings need and that
the forest palette does not name: the card, the hairline between two rows and
the badge. So the settings, the Home and the landing page read the same
values and can never drift apart.

| Change | Where |
| --- | --- |
| The palette | `apps/mobile/src/features/settings/settings-theme.ts` |
| The forest field | `apps/mobile/src/features/settings/components/settings-field.tsx`: the glow at the top is a `react-native-svg` radial gradient |
| The card of the rows | `apps/mobile/src/features/settings/components/settings-card.tsx` |
| The row | `apps/mobile/src/features/settings/components/settings-row.tsx`: an icon in a tinted square, the name, the state and the chevron |
| The label of a section | `apps/mobile/src/features/settings/components/settings-section-label.tsx` |
| The header of a page | `apps/mobile/src/features/settings/components/settings-header.tsx` |
| The back affordance | `apps/mobile/src/features/settings/components/settings-back-button.tsx` |
| The block of a result | `apps/mobile/src/features/settings/components/settings-highlight-card.tsx` |
| The shell of a sub-page | `apps/mobile/src/features/profile/profile-shell.tsx`: every sub-page inherits the field and the rhythm |

The theme lives in the **Mobile** app only. The Web client keeps the palette
of the product in `packages/ui`, because the Stitch screens are mobile
screens and the two clients do not have to look the same.

The `Panel` of `apps/mobile/src/components/panel.tsx` is untouched: the
screens that are not the settings keep the palette of the product.

---

## 10.7 The program of the invitation (2026-11-27)

The program of the invitation has an address of its own on both clients:
`/profile/referral`. It belongs to the **Profile** destination, because it is
a part of the plan of the user, and it opens from the subscription screen of
both clients.

The Web app had the panel of the program but not the address: the route was
in the tree and the screen answered with a 404, and the test of the shared
tree and the check of the route table of this note both failed.

| Part | Where |
| --- | --- |
| The route | `packages/navigation/src/routes.ts`: `/profile/referral` belongs to the `profile` destination |
| The screen on Mobile | `apps/mobile/src/app/(tabs)/profile/referral/index.tsx`, `apps/mobile/src/features/billing/screens/referral-screen.tsx` |
| The screen on the Web | `apps/web/app/(app)/profile/referral/page.tsx`, `apps/web/src/features/billing/referral-screen.tsx` |
| The way in | The subscription screen of both clients: `referral.openProgram` opens the address |
| The tests | `apps/web/src/features/navigation/routes.test.ts`, `apps/web/e2e/navigation.spec.ts` |

The numbers of the program come from the server on both clients, so the
rules of the program are never written twice.

---

## 11. The Rules for New Features

A new screen is placed in the destination its question belongs to. It never
gets a seventh destination and never gets a new tab.

A new route is added to the route table of `packages/navigation`, so the
deep links and the active state know about it.

A new quick action is added to the quick actions of the package, not to the
shell of an app.

A new navigation event is added to the events of the package and is built by
`buildNavigationEvent`, so the rule about the health data holds for every
event.
