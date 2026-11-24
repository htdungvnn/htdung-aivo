# Dashboard — Implementation Notes

> Feature: Authenticated User Dashboard
> Specification: [`docs/features/dashboard/README.md`](README.md)
> Status: Implemented (MVP of Section 51)

This document records how the Authenticated User Dashboard was built, where the
implementation lives and every place where the implementation deviates from the
specification.

---

## 1. What was built

The dashboard is the screen a user sees right after they sign in. It answers
four questions at once: where am I now, how am I progressing, what does the
data mean and what should I do next.

The dashboard is a **read-only report**. It owns no data of its own: it reads
the measurements of the body feature, the profile and the plan of the
onboarding feature, the meals of the nutrition feature and the sessions of the
coach feature, and it hands them to the deterministic engine of
`@aivo/analytics`.

### 1.1 The layers

```text
apps/mobile ─┐
              ├──> apps/api ──> packages/analytics ──> packages/types
apps/web ────┘         │                  │
                        │                  └──> packages/validation
                        └──> apps/api/src/db (D1)
```

| Layer | Package | Responsibility |
| ----- | ------- | -------------- |
| Contracts | `packages/types/src/dashboard.ts` | The shared shapes of the dashboard. |
| Validation | `packages/validation/src/dashboard.ts` | The shared request validation. |
| Calculation | `packages/analytics/src/dashboard.ts` | The pure functions that build the cards, the brief, the recommendations and the score. |
| API | `apps/api/src/features/dashboard/*` | The aggregated endpoint and its configuration. |
| Web | `apps/web/src/features/dashboard/*` | The screen, the client and the view model. |
| Mobile | `apps/mobile/src/features/dashboard/*` | The screen, the client, the hook and the view model. |
| Copy | `packages/i18n/src/dictionaries/dashboard.ts` | The words of the dashboard, in `vi` and `en`. |

---

## 2. The endpoint

```http
GET /dashboard?period=30d&tz=Asia/Ho_Chi_Minh
```

One request answers everything the screen shows. The client never makes dozens
of requests to render the initial screen (Section 30 of the specification).

The endpoint is mounted at the root of the API, like `/analysis`, and not
under `/api/dashboard` as the specification writes it. The API of AIVO mounts
every feature at the root, and the specification uses the prefix as a
conceptual marker.

### 2.1 The parameters

| Parameter | Accepted | Default |
| --------- | -------- | ------- |
| `period` | `7d`, `30d`, `3m`, `1y` | `30d` |
| `tz` | Any IANA timezone name | `Asia/Ho_Chi_Minh` |

The four periods are the ones the MVP offers (Section 51). The dashboard does
not accept an explicit range: the screen is a report of a named period, and
the analysis is the place where a user picks an arbitrary range.

### 2.2 The error codes

```text
INVALID_REQUEST
DASHBOARD_NO_DATA
DASHBOARD_INTERNAL_ERROR
```

`DASHBOARD_NO_DATA` is declared but never returned: an account without data
produces a dashboard whose widgets are empty, not an error. The code stays in
the public union so that a later phase can use it without a breaking change.

---

## 3. The calculation layer

`packages/analytics/src/dashboard.ts` is pure. It reads the metrics the other
engines calculated and turns them into the cards, the brief, the
recommendations and the score of the screen.

| Function | Responsibility |
| -------- | -------------- |
| `calculateProgress` | The share of a target, clamped between zero and one. |
| `buildComparison` | The comparison against the previous day or the previous period. |
| `buildMacro` | One macro of the nutrition. |
| `buildBody` | The body progress, with the metric the data supports. |
| `buildActivity` | The activity of the user over the period. |
| `buildWorkout` | The training of the user over the period. |
| `buildNutrition` | The nutrition of the user over the period. |
| `buildActivityCard` | The activity card of the day. |
| `buildCaloriesCard` | The calories card of the day. |
| `buildWorkoutCard` | The workout card of the day. |
| `buildNutritionCard` | The nutrition card of the day. |
| `buildToday` | The four cards that describe today. |
| `buildBrief` | The daily brief. |
| `buildRecommendations` | The recommended next actions. |
| `buildScore` | The AIVO daily score. |
| `buildWidgetStates` | The state of every widget. |
| `buildDashboard` | The whole dashboard. |

### 3.1 No duplicated formulas

The dashboard never calculates a metric of its own. It calls
`calculateBodyAnalytics`, `calculateGoalAnalytics`, `calculateNutritionAnalytics`,
`calculateWorkoutAnalytics`, `calculateRecoveryAnalytics` and `buildInsights` of
the analysis engines, and it only assembles their results. Every formula of
the dashboard is new, but every metric it shows comes from the engines that
already exist.

### 3.2 The AIVO daily score (Section 27)

The score is a **coaching score**, never a medical health score. It combines
four components: the activity, the workout, the nutrition and the consistency.

A component that could not be calculated is **left out** instead of lowering
the score, and the remaining components are averaged. A user who did not log a
meal is not a user who ate badly. When no component could be calculated at
all, the score is `null` and its state is `insufficient_data`.

### 3.3 The daily brief (Sections 20 and 31)

The brief is deterministic. The server sends the **kind** of a statement and the
**numbers** it is based on, never a sentence:

```json
{
  "kind": "workout_consistency_up",
  "values": { "current": 3, "previous": 2, "unit": "sessions" }
}
```

The clients turn the kind into a translation key and interpolate the numbers,
so the sentence is written in the language of the visitor. The screen never
waits for a model.

### 3.4 The recommended actions

The recommendations are deterministic too. Every action carries the kind of the
action, the feature it leads to and the numbers it is based on, so the client
writes the title, the reason and the label of the button in the language of
the visitor.

---

## 4. Independent widgets (Section 36)

Every widget carries its own state:

```text
loading | ready | empty | insufficient_data | error
```

The dashboard is `partial` when at least one widget is ready and at least one
widget is missing its data. The screen then shows what it can and marks the
rest as missing, instead of hiding the whole screen behind an error.

The state of the whole dashboard is `empty` when no widget carries data.

---

## 5. The deviations from the specification

### 5.1 The steps are never invented (Sections 34 and 46)

AIVO has **no source of steps** today: there is no pedometer integration, no
HealthKit or Google Health Connect connection and no table that stores steps.
The onboarding plan carries a `dailySteps` **target**, but a target is not a
measurement.

The dashboard therefore:

- reports `stepsToday` and `stepsYesterday` as `null`;
- reports `stepsTracked` as `false`;
- reports the step goal of the plan in `stepGoal`;
- marks the activity widget as `empty` and shows the note that no step source
  is connected.

A zero would read as "the user did not move today", which is a measurement the
data does not support. The activity chart therefore charts the **sessions per
day**, and the widget becomes the session widget as soon as a source of steps
exists.

### 5.2 The endpoint path

The specification writes `GET /api/dashboard`. The API of AIVO mounts every
feature at the root, so the endpoint is `GET /dashboard`, like `/analysis`.

### 5.3 The periods

The specification offers `7D`, `30D`, `3M` and `1Y` in the MVP. The endpoint
accepts exactly these four. The analysis keeps its six periods, including
`6m` and `all`.

### 5.4 The brief and the recommendations are localized by the clients

The specification describes an "AI Daily Insight". The insight list of the
analysis is still written by the server, because an insight explains a metric
and therefore needs the metric it explains. The brief and the recommendations
are different: they are short statements and short actions, so they travel as
structured kinds and are written by the clients. This keeps the dashboard
instant and the copy in one place.

### 5.5 The goal ring is a progress bar

The specification shows a goal ring. The shared `AivoProgressChart` of the
analysis is a progress bar, so the dashboard reuses it instead of introducing
a second component for the same job.

### 5.7 Two periods only (2026-11-17, both clients)

At the request of the product owner the dashboard and the analysis offer
"1 tuần" (`7d`) and "1 tháng" (`30d`) only (`DASHBOARD_PERIODS`,
`ANALYSIS_PERIODS` of both clients). The endpoints still accept the longer
periods of 5.3, so the contract and an old link are unchanged.

### 5.8 The Home carries the forest field of the brand (2026-11-23, Mobile)

The Home page of the Mobile client was rebuilt on the Stitch design of the
brand: "Bảng điều khiển — Hôm nay" and "Bảng điều khiển — Lịch sử theo tuần".

The page carries **its own deep forest field**, the same direction as the
landing page. Only the Home carries it: every other destination keeps the
palette of the product.

| Piece | Where |
| ----- | ----- |
| The palette of the Home | `packages/theme/src/home-colors.ts` (`darkHomePalette`, `lightHomePalette`, `homePaletteFor`). |
| The roles of the components | `apps/mobile/src/features/dashboard/home/theme.ts`. |
| The geometry of the page | `apps/mobile/src/features/dashboard/home/scale.ts`. |
| The view model | `apps/mobile/src/features/dashboard/home/view-model.ts`. |
| The state of the page | `apps/mobile/src/features/dashboard/home/hooks/use-home-data.ts`. |
| The cards | `apps/mobile/src/features/dashboard/home/components/`. |

The tokens of the Home are checked against WCAG 2.1 in
`packages/theme/src/home-colors.test.ts`.

The Home is the only page that passes its own colors to the shared tab bar:
`PageTabsHeader` and `SegmentedTabs` accept an optional palette, so the tabs
never sit on a field they do not belong to. Every other page keeps the
default, which is the theme of the app.

The page owns its horizontal padding (`Spacing.four`) and its width
(`MaxContentWidth`), exactly like the other tab pages. The cards of the
dashboard never pad themselves a second time.

The page holds **one** scroll view. The dashboard content renders a plain
`View`, not a nested `ScrollView`, so the page never fights the scroll of its
parent.

### 5.9 Two views, no steps, no next actions (2026-11-17, both clients)

At the request of the product owner the Home is split into two views, and the
Web client now follows the Mobile client:

| View | URL | Content |
| --- | --- | --- |
| Hôm nay | `/home` | missions, three rings (calories, nutrition, workout), weight and BMI, the score ring with its components, the brief |
| Lịch sử theo tuần | `/home?view=history` | the period switch (default `7d`), the goal, the body chart, sessions, workout bars and minutes, the macro meter, calories and protein charts, the insights, a link to the weekly reports |

- The steps tile and note are gone: AIVO has no step source (5.1). The
  nutrition ring takes their place.
- The "what to do next" section is gone. The API still sends
  `recommendations`; the contract is unchanged.
- Every metric keeps one color on both clients: `packages/theme/src/chart-colors.ts`
  feeds `--aivo-chart-*` in `apps/web/app/globals.css` and `CHART_COLORS` of
  `apps/web/src/features/analysis/charts/chart-data.ts`.
- The Web ring and meter (`aivo-ring.tsx`, `aivo-meter.tsx`) keep the contract
  of the Mobile ones; only the renderer differs (SVG and DOM instead of Skia).
  A meter row past its target keeps its color and gets an outline.

### 5.10 The Web dashboard follows the Stitch desktop design (2026-11-24)

The Web client was rebuilt on the Stitch desktop design of the brand: "AIVO -
Đăng nhập (Web Desktop)", "Bảng điều khiển - Hôm nay (Web Desktop)" and
"Bảng điều khiển - Lịch sử theo tuần (Web Desktop)". The Mobile client already
carried the same design (5.8), so the two clients now show one product.

| Piece | Where |
| ----- | ----- |
| The forest field of the signed-in area | `apps/web/app/globals.css` (`.aivo-field`, the `--aivo-field-*` tokens). |
| The palette of the field | `packages/theme/src/home-colors.ts` (`darkHomePalette`, `lightHomePalette`, `homePaletteFor`). |
| The shell of the signed-in area | `apps/web/src/features/navigation/app-shell.tsx`. |
| The primitives of the field | `apps/web/src/features/dashboard/components/field-card.tsx`. |
| The cards of Today | `apps/web/src/features/dashboard/components/today-cards.tsx`. |
| The cards of the weekly history | `apps/web/src/features/dashboard/components/week-cards.tsx`. |
| The screen that assembles them | `apps/web/src/features/dashboard/dashboard-screen.tsx`. |
| The copy of the shell and of the screens | `packages/i18n/src/dictionaries/web-dashboard.ts`. |

#### The forest field is scoped, not global

The signed-in area sits on the deep forest field of the brand, while the
product palette of the other destinations is the navy one. The two therefore
cannot share one set of tokens.

`.aivo-field` remaps the **Tailwind theme variables** (`--color-canvas`,
`--color-surface`, `--color-brand`, ...) and the raw chart variables
(`--aivo-mist`, `--aivo-line`, `--aivo-ink`, `--aivo-muted`, `--aivo-brand`)
onto the forest ones. Every descendant inherits the remapping, so the shared
primitives of `packages/ui` and the charts of the product read the field
without being rewritten one class at a time.

The Tailwind variables are remapped and not only the raw ones, because a
utility such as `bg-surface` reads `var(--color-surface)`. A raw variable
alone would be substituted on the root element, before the field ever reaches
it.

The forest tokens follow the theme of the visitor, so the field of the light
theme is the light field of `home-colors.ts` and the field of the dark theme
is the deep one.

#### The design draws only what the data supports

The Stitch design is a mockup: it shows a step count, a sleep graph and a
version string that AIVO does not have. The screen never repeats them.

- **No steps.** AIVO has no step source (5.1). The rings are calories,
  nutrition and workout, and the activity tile of the biometric card is not
  rendered.
- **No sleep.** The API has no sleep data, so no sleep graph is drawn.
- **No version string.** The header does not claim a version of the product.
- **No compliance claim.** The login screen does not claim HIPAA compliance.
  The privacy notice states what AIVO actually does with the data of the
  user.
- **Only the providers AIVO supports.** The login screen offers Google,
  Facebook and the email OTP. There is no Apple button and no password
  field, as `docs/features/auth/04-suggested-web-structure.md` requires.

#### The shell

The sidebar of the desktop shell is sticky and carries the mark, the plan of
the subscription, the quick actions, the destinations and the user. The top
bar carries the date of the day. The shell still declares exactly **one**
`<main id="main">`, as `apps/web/src/features/navigation/landmarks.test.ts`
requires, so the screens inside it never declare a `<main>` of their own.

The surfaces name their radius with the tokens of the design system
(`--radius-panel`, `--radius-card`, `--radius-control`) instead of a raw
class, as `apps/web/src/features/surfaces-radius.test.tsx` requires.

#### The copy

The copy of the Web shell, of the sign-in and of the two views lives in
`packages/i18n/src/dictionaries/web-dashboard.ts`, in `vi` and `en`. It holds
only the words of the **desktop** layout: the words of the Mobile layout stay
where they are, so neither of them drifts away from the other.

A sentence that already exists is never written twice. The sign-in screen
reads `auth.yourAiHealthCoach` and not a new key of its own, so the phrase
about the AI health coach stays one phrase in the product.

#### The contrast of the mint

The mint `#10B981` is the background of a solid action, so the ink on top of
it is `#003824` (`--color-on-brand-surface`) and not white. White on the mint
is a contrast of about 2.5:1, which fails WCAG AA.

---

## 6. The copy

The dashboard copy lives in `packages/i18n/src/dictionaries/dashboard.ts`, in
`vi` and `en`. Vietnamese is the source of truth and English is enforced by
the type of the dictionary.

The copy is short and concrete. A widget without data says so, in the words of
the product, instead of showing a zero.

---

## 8. Reaching the dashboard

The dashboard is the screen a user sees right after they sign in, so the way
into it is part of the feature.

### 8.1 Where a sign-in lands

The API never sends the Web client to a page of the app on its own. It sends
the visitor back to the origin of the web app after a provider sign-in, marked
with `?isNewUser=<bool>`, and the email OTP path moves the visitor to the
signed-in area directly.

Both paths end in the signed-in area, and the signed-in area decides what the
user sees:

```text
/app
  ↓
GET /auth/session
  ↓
GET /onboarding
  ↓
onboarding complete or dismissed?
  │
 ┌─┴─┐
 NO  YES
 │    │
 ▼    ▼
/onboarding  dashboard
```

The rule lives in `packages/onboarding-content/src/guard.ts`, so the Web and
the Mobile client send a user to the same place. The Mobile app used to carry
its own copy of the rule; it now uses the shared one.

A user who **dismissed** the onboarding keeps the dashboard. The onboarding is
only forced while the user has neither completed it nor stepped away from it.

### 8.2 The landing page stays a landing page

A visitor who only reads the landing page stays there. The redirect to the
signed-in area happens only for a destination the API marked, so a signed-in
visitor can still read the landing page.

---

## 9. The tests

| Suite | What it covers |
| ----- | -------------- |
| `packages/analytics/src/dashboard.test.ts` | The progress, the comparison, the cards, the brief, the recommendations, the score and the widget states. |
| `packages/onboarding-content/src/guard.test.ts` | The rule that decides between the dashboard and the onboarding. |
| `apps/api/src/features/dashboard/dashboard.service.test.ts` | The request, the empty dashboard, the missing values, the isolation between two users. |
| `apps/api/src/features/dashboard/dashboard.routes.test.ts` | The authentication, the invalid periods, the public error shape, the isolation between two users. |
| `apps/web/src/features/dashboard/dashboard-screen.test.tsx` | The cards, the brief, the recommendations, the missing values, the error state. |
| `apps/web/app/(app)/home/page.test.tsx` | The way into the dashboard, the onboarding gate and the dismissed state. |
| `apps/web/src/features/landing/hooks/use-post-auth-redirect.test.tsx` | The redirect after a provider sign-in. |
| `apps/mobile/src/features/dashboard/view-model.test.ts` | The mapping of the kinds onto the translation keys. |
| `apps/mobile/src/features/dashboard/home/view-model.test.ts` | The rings, the week, the meal and the weight change of the Home. |
| `apps/mobile/src/features/dashboard/page-width.test.ts` | The padding and the width of the Home against the other tab pages. |
| `apps/mobile/src/features/dashboard/home-tabs.test.ts` | The two views of the Home and the way into the weekly report. |
| `packages/theme/src/home-colors.test.ts` | The tokens of the Home and their contrast against WCAG 2.1. |
| `apps/web/e2e/dashboard.spec.ts` | The cards, the score, the brief, the recommendations and the error state in a browser. |
| `apps/web/e2e/sign-in.spec.ts` | The journey of a sign-in: the landing page, the dashboard and the onboarding gate. |
| `apps/web/e2e/login.spec.ts` | The three sign-in methods of the login screen and the absence of a password field. |
| `apps/web/e2e/navigation.spec.ts` | The six destinations, the active state and the redirect of the old paths. |

---

## 10. The verification

```bash
pnpm check-types
pnpm lint
pnpm test
pnpm --filter web test:e2e
```

The e2e suite needs a build first: `vite preview` serves the build output, so
a run against a stale build reports failures that the source does not have.

Three tests of `apps/web/e2e/appearance.spec.ts` fail on `main` as well: the
button that switches the theme is not found once the language changed. They
are unrelated to the redesign and are reported, not fixed here.
