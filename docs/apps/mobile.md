# `apps/mobile`

The AIVO app for iOS and Android: Expo Router and React Native.

## Layout

```text
apps/mobile/src/
├── app/                 the routes, one file per screen
│   ├── (auth)/          sign-in and OTP verification
│   ├── (onboarding)/    onboarding flow
│   ├── (tabs)/          home, plan, coach, meals, profile
│   ├── auth/            the OAuth deep link (aivo://auth/callback)
│   └── progress/        old paths, redirected to the coach tab
├── components/          the shared components (AivoText, Button, Panel, …)
├── constants/           the spacing, radius and typography tokens
├── features/            analysis, auth, billing, body, coach, dashboard,
│                        legal, missions, navigation, nutrition, onboarding,
│                        plan, profile, schedule, settings, weekly-report
└── hooks/               the shared hooks
```

Every text renders through `AivoText` and every field through `AivoInput`.
The `_layout.tsx` files define the navigators.

## Configuration

```bash
cp apps/mobile/.env.example apps/mobile/.env.local
```

```text
EXPO_PUBLIC_AIVO_API_URL=https://api.aivo.website
EXPO_PUBLIC_AIVO_REDIRECT_URI=aivo://auth/callback
EXPO_PUBLIC_APP_VARIANT=development
```

The Expo CLI inlines every `EXPO_PUBLIC_*` variable into the bundle, so the
dev server has to be restarted after a change. A variable already present in
the shell wins over the file. By default the app talks to the deployed API,
so no local Worker is needed for UI work.

## Commands

```bash
pnpm --filter mobile start     # the Expo dev server
pnpm --filter mobile ios       # a native iOS build
pnpm --filter mobile android   # a native Android build
pnpm --filter mobile lint
pnpm --filter mobile check-types
pnpm --filter mobile test
```

A library with native code needs a new development build. The rules of the
Expo agents are in `apps/mobile/AGENTS.md`.

## Authentication

The app never makes an authentication decision of its own.

- **Email OTP.** `POST /auth/email/otp/request`, then
  `POST /auth/email/otp/verify` with `client: "mobile"`, so the session token
  comes back in the body.
- **Google and Facebook.** The app opens the provider in a browser session and
  the API redirects to `aivo://auth/callback` with a single-use code, redeemed
  once with `POST /auth/session/exchange`.
- **The session token** is stored with `expo-secure-store` and
  `WHEN_UNLOCKED_THIS_DEVICE_ONLY`, never in `AsyncStorage`, and is sent as a
  bearer token.

The deep link has to be in `AUTH_MOBILE_ALLOWED_REDIRECTS` of the API.

## Purchases

The app sells nothing: the stores require their in-app purchase. The
subscription screen shows the plans and the referral program, and points to
the web for an upgrade.
