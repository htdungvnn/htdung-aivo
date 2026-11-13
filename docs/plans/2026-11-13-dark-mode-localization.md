# Dark Mode + Localization (VN/EN) Implementation Plan

**Goal:** Add a Dark/Light theme switch (Dark by default) and a Vietnamese/English switch (Vietnamese by default) to the Web and Mobile clients, localize every piece of interface copy, and localize the shared content packages and the API notice as well.

**Architecture:** Two new shared packages are added: `@aivo/i18n` (locale resolution, translation dictionaries, plural/interpolation, formatting) and `@aivo/theme` (theme definition and resolution). The Web app applies a `dark` class on `<html>` and binds the Tailwind v4 `custom-variant` so the `dark:` prefix follows that class; the Mobile app switches through `useColorScheme()` and token constant tables. Preferences are stored locally only (Web `localStorage`, Mobile `AsyncStorage`) and apply even when the user is not signed in. The API recommendation `notice` changes from an English string to a stable code (`RecommendationNoticeCode`) that the client localizes — this is the only public API contract change.

**Tech Stack:** React 19 / Next.js 16 (vinext) / Tailwind CSS v4 / Expo SDK 58 / React Native 0.88 / TypeScript 5.9 / Vitest / Playwright

**Spec:** User instruction (2026-11-13): "add DarkMode for WebUI + Mobile APP with DarkMode is default / add Localize VN/EN with VN is default"

---

## Global Constraints

- **Dark is the default theme.** The first visit (no local preference) must render the Dark theme. On the Web the `<head>` inline script writes `class="dark"` and `color-scheme: dark` before the first paint, which avoids a white flash.
- **Vietnamese (`vi`) is the default language.** The first visit must render Vietnamese copy.
- **Preferences are stored locally only.** The Web uses `localStorage`, Mobile uses `@react-native-async-storage/async-storage`. They are not synced to the account, do not change the database and do not change the authentication contract.
- **No new framework-level i18n dependency.** Do not introduce `i18next` / `next-intl` / `react-intl`. Build the in-house `@aivo/i18n` package where the dictionaries are plain TypeScript objects.
- **Mobile may add one dependency:** `@react-native-async-storage/async-storage@2.2.0` (the version bundled with Expo SDK 58), used only to store the theme/language preferences. **It is not used for the session token** (the token still goes through `expo-secure-store`).
- **Single source of copy.** Web and Mobile must not each write their own copy. Shared copy lives in `@aivo/i18n`; domain copy (onboarding options, nutrition labels) lives in the existing `@aivo/onboarding-content` and `@aivo/nutrition-content` packages, which become locale-aware.
- **Public API contract change (this one only):** `RecommendationResponse.notice` changes from `string | null` to `RecommendationNoticeCode | null`. The codes are: `NO_MATCH_WITH_BUDGET` / `NO_MATCH_WITH_TIME` / `NO_MATCH`. Keeping the English copy in `notice` is removed and the client localizes by code. The response schema and `docs/features/api-reference.md` are updated in sync.
- **No invented clinical thresholds or medical claims.** The translation must not change the original meaning and must not add promises beyond the existing disclaimers.
- **The Web theme switches through CSS variables; no `dark:` branches in every component.** All colours must come from `@theme` tokens, and dark mode only redefines the token values.
- **The Mobile theme switches through token constant tables; no conditional colour values in components.** All colours must come from the dark variants of `Colors` / `NutritionColors` / `OnboardingColors`.
- **TypeScript strict; `any` must not be used.** The dictionary keys are inferred from the `vi` dictionary, and the `en` dictionary must be exactly isomorphic with `vi` (a missing key is a type error).
- **The security rules are unchanged:** preferences are stored locally and contain no tokens; they must not be written to logs; and they must not influence authorization decisions.

## Review Focus

1. First visit (no preference) → the Web `<html>` must carry the `dark` class on the very first frame and the copy must be Vietnamese. A single frame of white background is a failure.
2. The user switches to Light and then refreshes → it must still be Light, and the language preference must stay unchanged (the two preferences are independent).
3. Under the Vietnamese locale, if the `dark` class is missing or the `vi` dictionary lacks a key → the page must fall back to English copy instead of rendering `undefined`.
4. The API returns an unknown notice code → the client must show the generic fallback copy and must not render `undefined` or throw.
5. Mobile `AsyncStorage` read fails (corrupted/unavailable) → it must fall back to the default Dark + `vi` and must not show a white screen.
6. Insufficient contrast between body text and background in dark mode, or an invisible focus ring → an accessibility regression.

---

## Task 1: `@aivo/i18n` Shared Localization Package

**Files:**

- Create: `packages/i18n/{package.json,tsconfig.json,eslint.config.mjs,vitest.config.ts}`
- Create: `packages/i18n/src/index.ts`
- Create: `packages/i18n/src/locale.ts`
- Create: `packages/i18n/src/dictionaries/{vi.ts,en.ts}`
- Create: `packages/i18n/src/format.ts`
- Create: `packages/i18n/src/*.test.ts`

**Interfaces:**

- Produces: `export type Locale = "vi" | "en"`
- Produces: `export const DEFAULT_LOCALE: Locale` (= `"vi"`), `export const SUPPORTED_LOCALES: readonly Locale[]` (= `["vi", "en"]`)
- Produces: `export function resolveLocale(value: string | null | undefined): Locale` — matches `vi`/`en` exactly (case-insensitive, `vi-VN`/`en-US` normalized to `vi`/`en`), otherwise returns `DEFAULT_LOCALE`
- Produces: `export function isLocale(value: unknown): value is Locale`
- Produces: `export type TranslationKey = keyof typeof viDictionary` (inferred from the `vi` dictionary)
- Produces: `export function translate(locale: Locale, key: TranslationKey, vars?: Record<string, string | number>): string` — falls back to `vi` when the `en` key is missing, and returns the key itself when that is missing too
- Produces: `export function formatNumber(locale: Locale, value: number, options?: Intl.NumberFormatOptions): string`
- Produces: `export function formatDate(locale: Locale, value: Date | string, options?: Intl.DateTimeFormatOptions): string`
- Produces: `export function localeTag(locale: Locale): string` — `"vi-VN"` / `"en-US"`
- Produces: `export const dictionaries: Record<Locale, Record<TranslationKey, string>>`

**Steps:**

- [ ] Write `packages/i18n/src/locale.test.ts`: `resolveLocale("vi")` → `"vi"`; `resolveLocale("VI")` → `"vi"`; `resolveLocale("vi-VN")` → `"vi"`; `resolveLocale("en-US")` → `"en"`; `resolveLocale("fr")` → `"vi"`; `resolveLocale(null)` → `"vi"`; `resolveLocale("")` → `"vi"`.
- [ ] Write `packages/i18n/src/format.test.ts`: `formatNumber("vi", 1840)` → `"1.840"`; `formatNumber("en", 1840)` → `"1,840"`; `formatNumber("vi", 7500, { style: "percent" })` works; `translate("vi", "some.key", { name: "AIVO" })` interpolates `{name}` correctly.
- [ ] Run `pnpm --filter @aivo/i18n test` and observe the failure (the module does not exist).
- [ ] Implement `packages/i18n/src/format.ts`: `translate` first takes `dictionaries[locale][key]`, falls back to `dictionaries[DEFAULT_LOCALE][key]` when missing and returns the `key` when that is missing too; interpolation uses `{name}` placeholders and returns the string unchanged if it still contains a placeholder after replacement.
- [ ] Implement `packages/i18n/src/locale.ts`: `resolveLocale` takes `value?.trim().toLowerCase()`, then checks the `split("-")[0]` prefix against `vi`/`en` and otherwise returns `DEFAULT_LOCALE`.
- [ ] Create `packages/i18n/src/dictionaries/vi.ts` and `en.ts`: `vi.ts` is the single source of the keys, and `en.ts` is constrained with `satisfies Record<TranslationKey, string>` so TypeScript enforces that both dictionaries have exactly the same keys. Cover at least these namespaces (this task only holds generic UI copy; the domain copy is filled in Tasks 3–4):
  - `nav.*` (features / howItWorks / aiCoach / progress / signIn / startFree / openApp)
  - `common.*` (loading / tryAgain / back / continue / cancel / save / today / remove / edit / add, etc.)
  - `auth.*` (continueWithGoogle / continueWithFacebook / continueWithEmail / emailLabel / emailPlaceholder / or / sending / verifying / resendCode / resendCodeIn / changeEmail / checkEmail / checkInbox / verify / invalidEmail / legal / yourAiHealthCoach)
  - `settings.*` (appearance / theme / themeDark / themeLight / language / languageVi / languageEn / settingsTitle)
  - `a11y.*` (skipToContent / openMenu / closeMenu / goBack / decrease / increase / verificationDigit)
- [ ] Implement `packages/i18n/src/index.ts` exporting all the symbols above.
- [ ] Run `pnpm --filter @aivo/i18n test`, `pnpm --filter @aivo/i18n check-types` and `pnpm --filter @aivo/i18n lint` and make them all green.
- [ ] No change is needed in the root `pnpm-workspace.yaml` (`packages/*` already matches); run `pnpm install` so the workspace links take effect.

---

## Task 2: `@aivo/theme` Shared Theme Package

**Files:**

- Create: `packages/theme/{package.json,tsconfig.json,eslint.config.mjs,vitest.config.ts}`
- Create: `packages/theme/src/index.ts`
- Create: `packages/theme/src/colors.ts`
- Create: `packages/theme/src/index.test.ts`

**Interfaces:**

- Produces: `export type ThemeMode = "dark" | "light"`
- Produces: `export const DEFAULT_THEME_MODE: ThemeMode` (= `"dark"`)
- Produces: `export type ThemePalette = { canvas; surface; surfaceAlt; forest; forestDeep; lime; limeSoft; ink; muted; line; mist; lavender; danger; onForest; onLime }`
- Produces: `export const darkPalette: ThemePalette`, `export const lightPalette: ThemePalette`
- Produces: `export function resolveThemeMode(value: string | null | undefined): ThemeMode` — `"light"` → light, `"dark"` → dark, anything else → `DEFAULT_THEME_MODE`
- Produces: `export function paletteFor(mode: ThemeMode): ThemePalette`
- Produces: `export type ThemePreference = { mode: ThemeMode; locale: Locale }`

**Steps:**

- [ ] Write `packages/theme/src/index.test.ts`: `resolveThemeMode("light")` → `"light"`; `resolveThemeMode("dark")` → `"dark"`; `resolveThemeMode(null)` → `"dark"`; `resolveThemeMode("LIGHT")` → `"light"`; `paletteFor("dark").canvas !== paletteFor("light").canvas`; `paletteFor("dark").ink` differs from `paletteFor("light").ink`.
- [ ] Run `pnpm --filter @aivo/theme test` and observe the failure.
- [ ] Implement `packages/theme/src/colors.ts`: the dark palette uses deep green ink as its base (canvas `#0B1411`, surface `#122019`, forest `#8FD44E` as the main accent, ink `#EAF3EE`, muted `#9BAAA3`, line `#25362E`, mist `#1B2B23`, lavender `#221F33`, lime `#B7F34A`, danger `#F2726F`); the light palette reuses the current values from the Web `globals.css` (canvas `#f7f8f3`, surface `#ffffff`, forest `#173b32`, ink `#14201c`, muted `#66736d`, line `#dde3df`, mist `#e7f3e6`, lavender `#eeeafb`, lime `#b7f34a`, danger `#d84a4a`). `forest` becomes lighter in dark mode because deep green is unreadable on a dark background — this is intentional and the reason is documented in a comment.
- [ ] Implement `packages/theme/src/index.ts` exporting the symbols above.
- [ ] Run `pnpm --filter @aivo/theme test`, `check-types` and `lint` and make them all green.
- [ ] Run `pnpm install` so the workspace links take effect.

---

## Task 3: Locale-Aware Shared Content Packages (onboarding-content / nutrition-content)

**Files:**

- Modify: `packages/onboarding-content/src/options.ts`
- Modify: `packages/onboarding-content/src/copy.ts`
- Modify: `packages/onboarding-content/src/answers.ts`
- Modify: `packages/onboarding-content/src/index.ts`
- Modify: `packages/nutrition-content/src/copy.ts`
- Modify: `packages/nutrition-content/src/calculate.ts` (`portionUnitLabel`)
- Modify: `packages/nutrition-content/src/index.ts`
- Create: `packages/onboarding-content/src/locale.test.ts`
- Create: `packages/nutrition-content/src/locale.test.ts`

**Interfaces:**

- Consumes: `Locale` from `@aivo/i18n`.
- Produces: `packages/onboarding-content` exports `goalOptions(locale)`, `activityOptions(locale)`, `experienceOptions(locale)`, `locationOptions(locale)`, `equipmentOptions(locale)`, `preferenceOptions(locale)`, `nutritionOptions(locale)`, `foodContextOptions(locale)`, `sleepOptions(locale)`, `trainingTimeOptions(locale)`, `unitOptions(locale)`, `physiologicalOptions(locale)` — all `(locale: Locale) => ChoiceOption<T>[]`.
- Produces: `packages/onboarding-content` exports `stepTitles(locale)`, `stepLeads(locale)`, `stepContext(locale)`, `fieldsetLabels(locale)` — all `(locale: Locale) => Record<...>`.
- Produces: `packages/onboarding-content` exports `reviewRows(profile, locale)` — the second parameter is a `Locale`.
- Produces: `packages/nutrition-content` exports `mealTypeLabels(locale)`, `nutritionSourceLabels(locale)`, `confidenceLabels(locale)`, `recommendationReasonLabels(locale)`, `noRecommendationNotice(locale)`, `planInfeasibleNotice(locale)`, `scanFailedNotice(locale)`, `emptyDiaryNotice(locale)`, `portionUnitLabel(unit, locale)`.
- **Keep the old export names as thin wrappers:** `STEP_TITLES` and the others become "English default" constants (the result of `stepTitles("en")`), so the API side and the existing tests keep working; the clients all switch to the new functional exports.

**Steps:**

- [ ] Write `packages/onboarding-content/src/locale.test.ts`: `goalOptions("vi")[0].label` is Vietnamese and differs from `goalOptions("en")[0].label`; `stepTitles("vi").WELCOME` contains Vietnamese characters; `reviewRows({ primaryGoal: "LOSE_FAT" }, "vi")[0].value` is the Vietnamese option copy.
- [ ] Write `packages/nutrition-content/src/locale.test.ts`: `mealTypeLabels("vi").BREAKFAST` is Vietnamese; `portionUnitLabel("PIECE", "vi")` !== `portionUnitLabel("PIECE", "en")`; `emptyDiaryNotice("vi")` contains Vietnamese characters.
- [ ] Run `pnpm --filter @aivo/onboarding-content test` and `pnpm --filter @aivo/nutrition-content test` and observe the failures.
- [ ] In `packages/onboarding-content/src/options.ts`, turn each `*_OPTIONS` constant into an internal `const GOAL_OPTIONS_VI: ChoiceOption<Goal>[] = [...]` plus `..._EN`, then export `export function goalOptions(locale: Locale): ChoiceOption<Goal>[] { return locale === "en" ? GOAL_OPTIONS_EN : GOAL_OPTIONS_VI; }`. **Every option needs a Vietnamese version**; translating only the label while omitting the description is not allowed.
- [ ] Handle `STEP_TITLES` / `STEP_LEADS` / `STEP_CONTEXT` / `FIELDSET_LABELS` the same way in `packages/onboarding-content/src/copy.ts`, keeping the old English constant exports.
- [ ] In `packages/onboarding-content/src/answers.ts`, change `reviewRows(profile)` to `reviewRows(profile, locale)`; also localize the review row labels ("Your goal", "Your start", "Training", "Experience", "Nutrition") — those five labels also go through the locale functions in `copy.ts`.
- [ ] In `packages/nutrition-content/src/copy.ts`, split each label map into VI/EN versions and export the locale functions.
- [ ] In `packages/nutrition-content/src/calculate.ts`, change `portionUnitLabel(unit)` to `portionUnitLabel(unit, locale)` and localize the unit names (`g` stays as-is; `piece`/`bowl`/`plate`/`cup` are `miếng`/`bát`/`đĩa`/`ly` in Vietnamese). **Keep the old single-argument signature working** (defaulting to `en`) so existing callers keep working.
- [ ] Run `test`, `check-types` and `lint` for both packages and make them all green.
- [ ] Run `pnpm --filter api check-types` to confirm the API side still compiles (the API only uses `MEALS` / `FOODS` / the calculation functions, not these labels).

---

## Task 4: API Notice Becomes A Stable Code

**Files:**

- Modify: `packages/types/src/nutrition.ts`
- Modify: `packages/validation/src/responses.ts`
- Modify: `apps/api/src/features/nutrition/recommendation/recommendation.service.ts`
- Modify: `apps/api/src/features/nutrition/recommendation/recommendation.service.test.ts`
- Modify: `apps/api/src/openapi/route-spec.ts` (if it describes the notice field)
- Modify: `docs/features/api-reference.md`

**Interfaces:**

- Produces: `packages/types` exports `export type RecommendationNoticeCode = "NO_MATCH_WITH_BUDGET" | "NO_MATCH_WITH_TIME" | "NO_MATCH"`
- Changes: the `RecommendationResponse.notice` type becomes `RecommendationNoticeCode | null`.
- Changes: `packages/validation`'s `recommendationResponseSchema.notice` becomes `z.enum(["NO_MATCH_WITH_BUDGET", "NO_MATCH_WITH_TIME", "NO_MATCH"]).nullable()`.

**Steps:**

- [ ] Change `packages/types/src/nutrition.ts`: add the `RecommendationNoticeCode` type, change the `notice` field type and update the comment to "a stable code that the client localizes".
- [ ] Change `packages/validation/src/responses.ts`: `notice` becomes `z.enum([...]).nullable()`.
- [ ] Change `apps/api/src/features/nutrition/recommendation/recommendation.service.ts`: `explainInfeasibility` returns a code instead of copy — budget present → `"NO_MATCH_WITH_BUDGET"`; only maxTime → `"NO_MATCH_WITH_TIME"`; otherwise `"NO_MATCH"`.
- [ ] Change `apps/api/src/features/nutrition/recommendation/recommendation.service.test.ts`: the original `expect(response.notice).toContain("budget")` becomes `expect(response.notice).toBe("NO_MATCH_WITH_BUDGET")`.
- [ ] Update the notice field description and values of the recommendation response in `docs/features/api-reference.md`.
- [ ] Run `pnpm --filter api test`, `pnpm --filter @aivo/validation test` and `pnpm --filter @aivo/validation check-types` and make them all green.

---

## Task 5: Web Theme Layer (Tailwind v4 Dark Tokens + Flash-Free First Frame)

**Files:**

- Modify: `apps/web/app/globals.css`
- Modify: `apps/web/app/layout.tsx`
- Create: `apps/web/src/features/settings/theme.ts`
- Create: `apps/web/src/features/settings/theme-script.tsx`
- Create: `apps/web/src/features/settings/use-theme.ts`
- Create: `apps/web/src/features/settings/theme.test.ts`

**Interfaces:**

- Produces: `apps/web/src/features/settings/theme.ts` exports `THEME_STORAGE_KEY = "aivo.theme"`, `readStoredThemeMode(): ThemeMode`, `writeStoredThemeMode(mode: ThemeMode): void`, `applyThemeMode(mode: ThemeMode): void` (toggles `classList.toggle("dark", mode === "dark")` on `document.documentElement` and sets `style.colorScheme`).
- Produces: `apps/web/src/features/settings/use-theme.ts` exports `useThemeMode(): { mode: ThemeMode; setMode: (mode: ThemeMode) => void }` (React state + `useEffect` syncing the DOM and `localStorage`).
- Produces: `apps/web/src/features/settings/theme-script.tsx` exports the `ThemeScript` component: an inline script inside `<head>` that reads `localStorage["aivo.theme"]`, falls back to `"dark"`, and applies the `dark` class and `color-scheme` to `documentElement` accordingly.

**Steps:**

- [ ] Write `apps/web/src/features/settings/theme.test.ts`: `readStoredThemeMode()` returns `"dark"` when `localStorage` is empty; a stored `"light"` returns `"light"`; a stored `"garbage"` returns `"dark"`; after `applyThemeMode("light")` the `document.documentElement` has no `dark` class; after `applyThemeMode("dark")` it has the `dark` class.
- [ ] Run `pnpm --filter web test` and observe the failure.
- [ ] Change `apps/web/app/globals.css`:
  - After `@import "tailwindcss";` add `@custom-variant dark (&:where(.dark, .dark *));` — binding the `dark:` prefix to `<html class="dark">`.
  - Change the colour tokens in `@theme` from fixed values to CSS variable references: define `:root { --aivo-canvas: #f7f8f3; ... }` and `.dark { --aivo-canvas: #0b1411; ... }`, then in `@theme { --color-canvas: var(--aivo-canvas); ... }`. **This is the key step:** the values in `@theme` reference the `:root` variables, so the utility classes Tailwind generates follow `.dark` automatically and no component needs a `dark:` branch.
  - Change the `color-scheme` in `:root` to `light dark`, overridden by `.dark` as `dark`.
  - Keep the existing fonts, motion and focus ring rules unchanged.
- [ ] Change `apps/web/app/layout.tsx`: render `<ThemeScript />` inside `<head>` (after the existing `js` class script and before the styles take effect) so the first frame already carries the correct `dark` class. The `lang` attribute of `<html>` becomes locale driven — `vi` on the first frame, updated by `useLocale` after the client hydrates `document.documentElement.lang`.
- [ ] Implement `apps/web/src/features/settings/theme.ts` and `use-theme.ts`.
- [ ] Run `pnpm --filter web test` and `check-types` and make them green.

---

## Task 6: Web Localization Layer (Provider + Hook + `<html lang>`)

**Files:**

- Create: `apps/web/src/features/settings/locale.ts`
- Create: `apps/web/src/features/settings/use-locale.ts`
- Create: `apps/web/src/features/settings/locale-provider.tsx`
- Create: `apps/web/src/features/settings/settings-menu.tsx`
- Create: `apps/web/src/features/settings/locale.test.ts`
- Modify: `apps/web/app/layout.tsx` (wrap with `LocaleProvider`)

**Interfaces:**

- Produces: `apps/web/src/features/settings/locale.ts` exports `LOCALE_STORAGE_KEY = "aivo.locale"`, `readStoredLocale(): Locale`, `writeStoredLocale(locale: Locale): void`, `detectLocale(): Locale` (reads `localStorage` → falls back to `navigator.language` → falls back to `DEFAULT_LOCALE`).
- Produces: `apps/web/src/features/settings/use-locale.ts` exports `useLocale(): { locale: Locale; setLocale: (locale: Locale) => void; t: (key: TranslationKey, vars?: Record<string, string | number>) => string }`.
- Produces: `apps/web/src/features/settings/locale-provider.tsx` exports `LocaleProvider` (a client component providing the locale and `t`).
- Produces: `apps/web/src/features/settings/settings-menu.tsx` exports `SettingsMenu`: a theme switch (two Dark/Light buttons with `aria-pressed`) and a language switch (two VI/EN buttons with `aria-pressed`).

**Steps:**

- [ ] Write `apps/web/src/features/settings/locale.test.ts`: `readStoredLocale()` returns `detectLocale()` when nothing is stored; a stored `"en"` returns `"en"`; a stored `"fr"` returns `"vi"`; after `writeStoredLocale("en")`, `readStoredLocale()` returns `"en"`.
- [ ] Run `pnpm --filter web test` and observe the failure.
- [ ] Implement `locale.ts`, `use-locale.ts` and `locale-provider.tsx`.
- [ ] Implement `settings-menu.tsx`: two `fieldset`s (or `role="group"` + `aria-label`), each with two `button`s, using `aria-pressed` to express the selected state and `bg-mist text-forest` for the selected style (which follows the tokens automatically in dark mode). **The state must not be expressed through colour alone.**
- [ ] Change `apps/web/app/layout.tsx`: wrap `{children}` with `<LocaleProvider>`. `LocaleProvider` is a client component and the layout is a server component, and this combination works in the Next App Router.
- [ ] Run `pnpm --filter web test`, `check-types` and `lint` and make them all green.

---

## Task 7: Localize The Web UI Copy + Wire In The Theme (All Pages)

**Files:**

- Modify: `apps/web/src/features/landing/landing-page.tsx`
- Modify: `apps/web/src/features/landing/components/*.tsx` (all 15 files)
- Modify: `apps/web/app/page.tsx`, `apps/web/app/app/page.tsx`, `apps/web/app/login/page.tsx`, `apps/web/app/verify/page.tsx`
- Modify: `apps/web/app/onboarding/page.tsx`, `apps/web/app/nutrition/*.tsx`
- Modify: `apps/web/src/features/onboarding/onboarding-flow.tsx`
- Modify: `apps/web/src/features/onboarding/components/*.tsx`
- Modify: `apps/web/src/features/nutrition/nutrition-home.tsx`, `recommendations-screen.tsx`, `meal-plan-screen.tsx`, `scan-flow.tsx`
- Modify: `apps/web/src/features/nutrition/components/*.tsx`
- Modify: `apps/web/src/features/landing/landing-page.test.tsx`, `apps/web/app/login/page.test.tsx`, `apps/web/app/verify/page.test.tsx`
- Modify: `apps/web/src/features/onboarding/onboarding-flow.test.tsx`, `apps/web/src/features/nutrition/*.test.tsx`
- Modify: `apps/web/e2e/*.spec.ts` (5 files)

**Steps:**

- [ ] Change `apps/web/src/features/landing/components/cta-link.tsx`, `section.tsx` and `section-header.tsx`: these are server components (without `"use client"`), so they **cannot call the `useLocale()` hook** directly. The approach: extract the landing copy into a `landingCopy(locale)` function in `apps/web/src/features/landing/copy.ts` and pass the locale in from the client layer. The minimal change: make `landing-page.tsx` a client component (it already renders client subcomponents), read `useLocale()` in it and pass `locale` as a prop to every section component.
- [ ] Give every component under `apps/web/src/features/landing/components/` a `locale: Locale` prop and replace the hardcoded English with `t("landing.xxx")` or the locale functions.
- [ ] Change `apps/web/src/features/landing/landing-page.tsx`: add `"use client"`, read the locale with `useLocale()` and pass it to the subcomponents.
- [ ] Change `apps/web/app/login/page.tsx` and `apps/web/app/verify/page.tsx`: they are already client components, so use `useLocale()` directly; the `login` validation error message becomes `t("auth.invalidEmail")`.
- [ ] Change `apps/web/app/app/page.tsx`: it is already a client component (`"use client"` at the top of the file), so use `useLocale()`.
- [ ] Change `apps/web/src/features/onboarding/onboarding-flow.tsx` (already a client): use `useLocale()`; `GOAL_OPTIONS` and the others become `goalOptions(locale)`; `STEP_TITLES` becomes `stepTitles(locale)`; `reviewRows(draft)` becomes `reviewRows(draft, locale)`; `MEAL_TYPE_LABELS` becomes `mealTypeLabels(locale)`.
- [ ] Change `apps/web/src/features/nutrition/*` the same way: `MEAL_TYPE_LABELS` → `mealTypeLabels(locale)`, `CONFIDENCE_LABELS` → `confidenceLabels(locale)`, `RECOMMENDATION_REASON_LABELS` → `recommendationReasonLabels(locale)`, `EMPTY_DIARY_NOTICE` → `emptyDiaryNotice(locale)`, `SCAN_FAILED_NOTICE` → `scanFailedNotice(locale)`.
- [ ] Change `apps/web/src/features/nutrition/recommendations-screen.tsx`: `response.notice` is now a code — look up the localized copy by code (`NO_MATCH_WITH_BUDGET` → `t("nutrition.noMatchWithBudget")`, `NO_MATCH_WITH_TIME` → `t("nutrition.noMatchWithTime")`, `NO_MATCH` → `t("nutrition.noMatch")`). **An unknown code must fall back to `t("nutrition.noMatch")` and must never render the code itself.**
- [ ] Replace every `.toLocaleString("en-US")` with `formatNumber(locale, value)`.
- [ ] Mount `<SettingsMenu />` (the theme + language switch entry point) in the landing page `Navbar` and in `apps/web/app/app/page.tsx`.
- [ ] Change `apps/web/src/features/landing/landing-page.test.tsx`: the assertions now match the Vietnamese copy (the default locale) and a new case asserts "renders Vietnamese by default".
- [ ] Change `apps/web/app/login/page.test.tsx`, `verify/page.test.tsx`, `onboarding-flow.test.tsx` and the nutrition tests: the copy assertions become Vietnamese; add a `useLocale` mock or use the real provider (default `vi`).
- [ ] Change `apps/web/e2e/*.spec.ts`: the copy assertions become Vietnamese; add a case verifying "the dark theme is the default" — `page.locator("html")` has the `dark` class; add another case where after switching to Light the `html` has no `dark` class and the copy switches to English.
- [ ] Run `pnpm --filter web test`, `check-types` and `lint` and make them all green.
- [ ] Run `pnpm --filter web test:e2e` and make it green (requires `pnpm --filter web build` + preview first).

---

## Task 8: Mobile Theme Layer (Token Table + Provider + Settings Entry Point)

**Files:**

- Modify: `apps/mobile/src/constants/theme.ts`
- Create: `apps/mobile/src/features/settings/theme.ts`
- Create: `apps/mobile/src/features/settings/use-theme.ts`
- Create: `apps/mobile/src/features/settings/settings-screen.tsx`
- Modify: `apps/mobile/app.json`
- Modify: `apps/mobile/src/app/_layout.tsx`

**Interfaces:**

- Produces: `Colors` in `apps/mobile/src/constants/theme.ts` is extended to `{ light: ThemeColors; dark: ThemeColors }`, where `ThemeColors` contains `text`, `background`, `backgroundElement`, `backgroundSelected`, `textSecondary`, `canvas`, `surface`, `forest`, `lime`, `ink`, `muted`, `mist`, `line`, `danger`.
- Produces: `apps/mobile/src/features/settings/theme.ts` exports `THEME_STORAGE_KEY = "aivo.theme"`, `readStoredThemeMode(): Promise<ThemeMode>`, `writeStoredThemeMode(mode: ThemeMode): Promise<void>` (going through `AsyncStorage`).
- Produces: `apps/mobile/src/features/settings/use-theme.ts` exports `useThemeMode(): { mode: ThemeMode; setMode: (mode: ThemeMode) => void; isReady: boolean }`.
- Produces: `apps/mobile/src/features/settings/settings-screen.tsx` exports `SettingsScreen`.

**Steps:**

- [ ] Add `"@react-native-async-storage/async-storage": "2.2.0"` to `apps/mobile/package.json`; run `pnpm install`.
- [ ] Change `apps/mobile/app.json`: set `expo.userInterfaceStyle` to `"dark"` (dark by default); add `"CFBundleLocalizations": ["vi", "en"]` and `"CFBundleAllowMixedLocalizations": true` to `ios.infoPlist`; leave `android` unchanged.
- [ ] Change `apps/mobile/src/constants/theme.ts`: complete the new tokens in `Colors.light` and `Colors.dark`; the dark values come from `darkPalette` in `@aivo/theme` and the light values from `lightPalette`. **Keep the `Colors[scheme]` access pattern unchanged** so that `useTheme()` and the existing components need no changes.
- [ ] Implement `apps/mobile/src/features/settings/theme.ts`: `AsyncStorage` reads and writes; when the read fails (`getItem` throws) it returns `DEFAULT_THEME_MODE` (dark).
- [ ] Implement `use-theme.ts`: `useState` + `useEffect` reading asynchronously; after the read completes it calls `setMode`; `setMode` writes to `AsyncStorage` and updates the state. `isReady` is false until the read completes.
- [ ] Change `apps/mobile/src/app/_layout.tsx`: the `ThemeProvider` (expo-router) uses `useThemeMode().mode` instead of the system `useColorScheme()`; **do not render anything that would flash white before the theme has been read** — use `isReady` to control the `AnimatedSplashOverlay` visibility, keeping the splash overlay up until the theme is known.
- [ ] Implement `settings-screen.tsx`: the theme switch (two Dark/Light `Pressable`s with `accessibilityState={{ selected }}`) and the language switch (VI/EN).
- [ ] Run `pnpm --filter mobile check-types` and `lint` and make them all green.

---

## Task 9: Mobile Localization Layer + Localize All UI Copy

**Files:**

- Create: `apps/mobile/src/features/settings/locale.ts`
- Create: `apps/mobile/src/features/settings/use-locale.ts`
- Create: `apps/mobile/src/features/settings/locale-provider.tsx`
- Modify: `apps/mobile/src/features/onboarding/theme.ts`
- Modify: `apps/mobile/src/features/nutrition/theme.ts`
- Modify: `apps/mobile/src/features/onboarding/screens/onboarding-screen.tsx`
- Modify: `apps/mobile/src/features/onboarding/components/*.tsx` (4 files)
- Modify: `apps/mobile/src/features/nutrition/screens/*.tsx` (4 files)
- Modify: `apps/mobile/src/features/nutrition/components/typography.tsx`
- Modify: `apps/mobile/src/app/(auth)/login.tsx`, `verify-otp.tsx`
- Modify: `apps/mobile/src/app/(tabs)/index.tsx`, `explore.tsx`
- Modify: `apps/mobile/src/features/auth/components/auth-button.tsx`, `otp-input.tsx`
- Modify: `apps/mobile/src/app/_layout.tsx` (wrap with `LocaleProvider`)

**Interfaces:**

- Produces: `apps/mobile/src/features/settings/locale.ts` exports `LOCALE_STORAGE_KEY = "aivo.locale"`, `readStoredLocale(): Promise<Locale>`, `writeStoredLocale(locale: Locale): Promise<void>`, `detectDeviceLocale(): Locale`.
- Produces: `apps/mobile/src/features/settings/use-locale.ts` exports `useLocale(): { locale: Locale; setLocale: (locale: Locale) => void; t: (key: TranslationKey, vars?: Record<string, string | number>) => string }`.
- Produces: `apps/mobile/src/features/settings/locale-provider.tsx` exports `LocaleProvider`.
- Produces: `packages/i18n`'s `TranslationKey` needs the Mobile specific namespace added: `mobile.*` (tabs home / explore, signOut, welcomeToAivo, yourAiHealthCoach, emailMeACode, byContinuingYouAgree, etc.).

**Steps:**

- [ ] Complete the `mobile.*` namespace keys in `packages/i18n/src/dictionaries/{vi,en}.ts`.
- [ ] Implement `locale.ts`: determine the device language with `getLocales()[0]?.languageTag` from `expo-localization` and normalize it with `resolveLocale`; read/write with `AsyncStorage`; fall back to `DEFAULT_LOCALE` when the read fails.
- [ ] Implement `use-locale.ts` and `locale-provider.tsx`.
- [ ] Change `apps/mobile/src/features/onboarding/theme.ts` and `apps/mobile/src/features/nutrition/theme.ts`: `OnboardingColors` / `NutritionColors` become objects keyed by scheme (`{ light, dark }`), **while keeping the `OnboardingColors.canvas` access pattern working**: export a `useOnboardingColors()` hook that reads `useTheme()` and change `OnboardingColors.xxx` in the components to `colors.xxx`. This requires changing every style reference in onboarding (6 files) and nutrition (5 files) — the styles are static in `StyleSheet.create`, so they become `useMemo` generated inside the component.
- [ ] Change `apps/mobile/src/features/onboarding/components/{typography,choice-card,number-stepper,onboarding-progress}.tsx`: accept a `colors` prop or use the hook; localize the copy (`Why AIVO asks`, `Step {n} of {total}`, `Back`, `Later`, `Continue`, `Saving...`, `Build my plan`, `Add`, `Not sure yet`, etc.).
- [ ] Change `apps/mobile/src/features/onboarding/screens/onboarding-screen.tsx`: `GOAL_OPTIONS` and the others become `goalOptions(locale)`; `STEP_TITLES` becomes `stepTitles(locale)`; `reviewRows(draft)` becomes `reviewRows(draft, locale)`; `FIELDSET_LABELS` becomes `fieldsetLabels(locale)`.
- [ ] Change `apps/mobile/src/features/nutrition/screens/*.tsx` (4 files): `MEAL_TYPE_LABELS` → `mealTypeLabels(locale)`, `CONFIDENCE_LABELS` → `confidenceLabels(locale)`, `RECOMMENDATION_REASON_LABELS` → `recommendationReasonLabels(locale)`; localize the notice copy; use `portionUnitLabel(unit, locale)`.
- [ ] Change `apps/mobile/src/features/nutrition/components/typography.tsx`: the `NutritionBar` label comes from the parent (already a label prop), so it stays.
- [ ] Change `apps/mobile/src/app/(auth)/login.tsx`: localize `Your AI health coach`, `Continue with Google/Facebook`, `or`, `Email address`, `Email me a code` and the legal copy; localize the `validateEmail` error message (`apps/mobile/src/features/auth/otp.ts` returns a key or a message — check it and change it to return a localizable key).
- [ ] Change `apps/mobile/src/app/(auth)/verify-otp.tsx`: localize `Check your inbox`, `We sent a 6-digit code to {email}`, `Verify`, `Resend code in {seconds}s` and `Use a different email` (`resendLabel` is a template string and has to become `t("auth.resendCodeIn", { seconds })`).
- [ ] Change `apps/mobile/src/app/(tabs)/index.tsx`: localize `Welcome to AIVO` and `Sign out`; change `apps/mobile/src/app/(tabs)/explore.tsx`: this is the Expo template example page — **keep it but localize the title**, or replace it with real AIVO content (recommended: replace it with a simple "Explore" placeholder with localized copy).
- [ ] Change `apps/mobile/src/features/auth/components/otp-input.tsx`: the `accessibilityLabel` `Verification digit {n}` becomes `t("a11y.verificationDigit", { n })`.
- [ ] Change `apps/mobile/src/app/_layout.tsx`: wrap `AuthProvider` with `<LocaleProvider>` (the order is LocaleProvider outermost, since it does not depend on auth).
- [ ] Change `apps/mobile/src/components/app-tabs.tsx`: localize the tab labels `Home`/`Explore`; make the tab colours follow the theme (there is already a `useColorScheme`, switch it to `useThemeMode`).
- [ ] Run `pnpm --filter mobile check-types`, `lint` and `test` and make them all green.

---

## Task 10: Wire Up The Settings Entry Point + End To End Verification + Documentation

**Files:**

- Modify: `apps/mobile/src/app/(tabs)/index.tsx` (add the settings entry point)
- Create: `apps/mobile/src/app/settings.tsx`
- Modify: `docs/features/api-reference.md`
- Create: `docs/features/dark-mode-localization.md`

**Steps:**

- [ ] Create `apps/mobile/src/app/settings.tsx` routing to `SettingsScreen`; add a "Settings" entry button next to the `AuthButton` in `apps/mobile/src/app/(tabs)/index.tsx` (`router.push("/settings")`).
- [ ] Write `apps/mobile/src/features/settings/settings.test.tsx` (if the mobile vitest environment supports rendering; the current mobile vitest uses `environment: "node"`, so **only pure functions are tested, not components**): `readStoredThemeMode` returns `"dark"` when nothing is stored; `readStoredLocale` returns `"vi"` when nothing is stored. These two functions need an injectable storage adapter for testing — design them to accept an optional `storage` parameter (defaulting to `AsyncStorage`).
- [ ] Update `docs/features/api-reference.md`: the type and values of the recommendation notice field.
- [ ] Write `docs/features/dark-mode-localization.md`: record the default behaviour (Dark / `vi`), where the preferences are stored, how to add new copy (edit the two dictionaries in `@aivo/i18n`) and what the dark tokens mean.
- [ ] Run the full repository verification: `pnpm lint`, `pnpm check-types`, `pnpm test` and `pnpm build`.
- [ ] Verify the Web end to end with Playwright: `/` is dark with Vietnamese by default; switching to Light removes the `dark` class from `<html>`; switching to English changes the copy; the preference survives a refresh; the keyboard Tab shows a visible focus ring; `prefers-reduced-motion` is still respected.
- [ ] Verify the Mobile rendering with Expo web (`pnpm --filter mobile web`): dark with Vietnamese by default; the settings page can switch to Light / English.
- [ ] Review the full `git diff` and confirm there are no leftover `TODO`s, no debug code and no token/secret written into the preference storage.

---

## Self-Review

**Spec coverage:**
- Dark mode by default → Task 5 (the Web `<head>` script, no flash) and Task 8 (Mobile `userInterfaceStyle: "dark"` + the splash overlay). ✅
- Dark/Light switching → Task 5 (`useThemeMode`), Task 8 (`useThemeMode`), Tasks 7/9 (mounting the settings entry point). ✅
- VN/EN switching with VN by default → Task 6 (Web), Task 9 (Mobile). ✅
- All UI copy localized → Task 7 (all Web pages), Task 9 (all Mobile pages). ✅
- Shared content packages localized → Task 3. ✅
- The API notice localized → Task 4. ✅
- Preferences stored locally → Tasks 5/6/8/9. ✅

**Step scan:** every step names the exact files, function signatures and expected output; there are no vague steps such as "handle edge cases". ✅

**Type consistency:** `Locale`, `ThemeMode`, `TranslationKey` and `RecommendationNoticeCode` are defined in Tasks 1–4 and consumed in Tasks 5–10 with consistent naming. `readStoredThemeMode` / `readStoredLocale` share the same names in the Web and Mobile packages but live in different packages, so there is no conflict. ✅

**Review Focus coverage:**
1. First frame flash → Task 5 Step 3 + the Task 10 Playwright verification.
2. The two preferences are independent → the Task 10 refresh verification.
3. Missing dictionary key fallback → the `translate` fallback chain in Task 1 Step 5 + the Task 1 tests.
4. Unknown notice code → the fallback in Task 7 Step 11.
5. AsyncStorage failure → Task 8 Step 5 + Task 10 Step 2.
6. Dark contrast → the palette values in Task 2 Step 3 + the Task 10 Playwright visual check.

**Proportion:** the plan has 10 tasks covering two clients + two shared packages + the API contract change, which is proportionate to the request; the full implementation is not copied into the plan.
