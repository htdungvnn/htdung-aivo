# Dark Mode & Localization (VN/EN)

> Status: Implemented

AIVO ships with a **dark theme** and **Vietnamese** as the default. Both
preferences can be changed by the user and both are stored **on the device
only**.

## The defaults

| Preference | Default | Stored under   |
| ---------- | ------- | -------------- |
| Theme      | `dark`  | `aivo.theme`   |
| Language   | `vi`    | `aivo.locale`  |

The defaults apply on the first visit, before anything is stored. A missing,
unreadable or corrupt stored value falls back to the default; a failing storage
never leaves the app without a theme or a language.

The language of the device is **not** consulted. AIVO is a Vietnam-first
product, so a first visit always speaks Vietnamese until the user chooses
another language.

## Where the preferences live

| Client | Storage                    | Notes                                              |
| ------ | -------------------------- | -------------------------------------------------- |
| Web    | `localStorage`             | Read by the inline `<head>` script before the first paint |
| Mobile | `AsyncStorage` (native) / `localStorage` (Expo web) | `apps/mobile/src/features/settings/storage.ts` picks the right one per platform |

The preferences are **not** synced to the account. They change no database row
and they change no API contract. They hold no token and no secret, and they
never influence an authorization decision.

The two preferences are independent: switching the theme does not change the
language, and switching the language does not change the theme.

## The packages

| Package          | Role                                                                      |
| ---------------- | ------------------------------------------------------------------------- |
| `@aivo/theme`    | The palette of both themes and the theme resolution helpers                |
| `@aivo/i18n`     | The locale resolution, the dictionaries and the formatting helpers         |

`@aivo/onboarding-content` and `@aivo/nutrition-content` became locale-aware:
their copy functions take a `Locale` as their first argument.

## The theme

`@aivo/theme` exports a `darkPalette` and a `lightPalette`. Every colour of
the product comes from one of the two palettes.

The Web applies the theme through CSS variables:

- `apps/web/app/globals.css` defines `:root { --aivo-* }` for the light values
  and `.dark { --aivo-* }` for the dark values.
- `@theme` maps the Tailwind tokens (`--color-canvas`, `--color-surface`, …)
  onto those variables, so a component never needs a `dark:` branch: the
  utility classes follow the theme automatically.
- `@custom-variant dark (&:where(.dark, .dark *));` binds the `dark:` prefix
  to the `dark` class on `<html>`.
- `apps/web/src/features/settings/theme-script.tsx` is an inline script in
  `<head>` that applies the stored theme **before the first paint**, so there
  is no white flash.

The Mobile applies the theme through token tables:

- `apps/mobile/src/constants/theme.ts` exposes `Colors.light` and `Colors.dark`,
  both built from the shared palette.
- `apps/mobile/src/features/settings/theme-provider.tsx` owns the theme and
  exposes `useThemeMode()`. The screen and the component styles are built in a
  `useMemo` from the resolved colours, so no component holds a hardcoded
  colour.
- `apps/mobile/app.json` sets `"userInterfaceStyle": "dark"`, so the native
  chrome and the splash screen are dark as well.

## The localization

`@aivo/i18n` exports:

```typescript
export type Locale = "vi" | "en";
export const DEFAULT_LOCALE: Locale;              // "vi"
export const SUPPORTED_LOCALES: readonly Locale[];
export function resolveLocale(value: string | null | undefined): Locale;
export function isLocale(value: unknown): value is Locale;
export function localeTag(locale: Locale): string; // "vi-VN" | "en-US"
export function translate(locale, key, vars?): string;
export function formatNumber(locale, value, options?): string;
export function formatDate(locale, value, options?): string;
```

`@aivo/i18n` also owns the label helpers of the features that carry a code
instead of a sentence: `authErrorMessage`, the `weekly*Key` helpers of the
weekly report, the `schedule*Key` helpers of the schedule and the
`subscription*Key` helpers of the subscription.

The dictionary keys are inferred from the Vietnamese dictionary, and the
English dictionary is constrained to exactly the same keys, so a missing key is
a **type error** rather than an `undefined` at runtime.

The translation falls back in this order:

1. the requested locale;
2. the Vietnamese dictionary (the default locale);
3. the key itself.

So a missing translation never renders `undefined`.

## Adding a new piece of copy

1. Add the key to `packages/i18n/src/dictionaries/<feature>.ts`, in the
   Vietnamese dictionary (the source of the keys).
2. Add the same key to the English dictionary of the same file. TypeScript
   rejects the change until the English text exists.
3. Use `t("your.key")` in the component.

The dictionary of a feature is its own file under
`packages/i18n/src/dictionaries/`, and `packages/i18n/src/dictionaries/index.ts`
merges them into the two dictionaries of the locales. The subscription has its
own dictionary, `subscription.ts`.

Domain copy (onboarding options, nutrition labels) lives in
`packages/onboarding-content` and `packages/nutrition-content`. Those packages
expose a `*Labels(locale)` / `*Options(locale)` function per label set and keep
the old English constant exports for the API side.

## The API contract

The API never returns a user facing sentence. A field that has to be shown to
the user carries a **stable code**, and the client renders it in the language
of the user.

`POST /nutrition/recommendations` answers with a `notice` of this kind:

| Code                   | Meaning                                                  |
| ---------------------- | -------------------------------------------------------- |
| `NO_MATCH_WITH_BUDGET` | No dish fits the budget the user gave                    |
| `NO_MATCH_WITH_TIME`   | No dish fits the preparation time the user gave          |
| `NO_MATCH`             | No dish fits the filters, and no single cause dominates  |

The field is `null` when the request produced at least one recommendation. An
unknown code falls back to the generic copy; the code itself is never shown
to the user.

The same rule applies to the authentication errors: the API answers with
`AuthErrorCode` values and the client maps them to a localized message.

## The settings screen

| Client | Entry point                        |
| ------ | ---------------------------------- |
| Web    | `HeaderPreferences` in the navbar of the landing page and in the shell of the signed-in area |
| Mobile | `SettingsScreen` in `apps/mobile/src/features/settings/` |

Both offer the same two switches:

- the theme switch: `Dark` / `Light`;
- the language switch: `Tiếng Việt` / `English`.

The selected option is expressed with `aria-pressed` on the Web and with
`accessibilityState={{ checked }}` on the Mobile, so the state is never
expressed through colour alone.

> **Note.** At the time of writing the `SettingsScreen` of the Mobile app is
> not mounted on a route. The theme and the language are reachable through the
> providers of the app, and the screen is the place where they will be
> exposed to the user.
