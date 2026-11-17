# `apps/mobile`

The AIVO mobile app. Expo Router, React Native, and the only place where the
mobile specific UI lives.

The full project overview lives in the [root README](../../README.md). The
environment setup lives in [docs/infra/environment.md](../../docs/infra/environment.md).
The Google and Facebook OAuth providers are configured in
[docs/infra/oauth-setup.md](../../docs/infra/oauth-setup.md).

## Configuration

The app reads its configuration from `apps/mobile/.env.local`, which is
created from the tracked template:

```bash
cp apps/mobile/.env.example apps/mobile/.env.local
```

```text
EXPO_PUBLIC_AIVO_API_URL=https://api.aivo.website
EXPO_PUBLIC_AIVO_REDIRECT_URI=aivo://auth/callback
EXPO_PUBLIC_APP_VARIANT=development
```

The Expo CLI inlines every `EXPO_PUBLIC_*` variable into the JavaScript
bundle, so the dev server has to be restarted after a change. A variable that
is already present in the shell environment wins over the value in the file.

In the development mode the app talks to the Auth Service that is already
deployed on the Cloudflare Worker, so no local API has to run for UI work.

## Commands

```bash
pnpm --filter mobile start        # the Expo dev server
pnpm --filter mobile run:ios      # a native iOS build
pnpm --filter mobile run:android  # a native Android build
pnpm --filter mobile lint
pnpm --filter mobile check-types
pnpm --filter mobile test
```

## Layout

```text
src/
├── app/                  the routes, one file per screen
├── components/           the shared UI components
├── constants/            the design tokens
├── features/
│   ├── auth/             the sign-in flow, the session, the OAuth deep link
│   ├── nutrition/        the scan, the diary, the meal plans
│   └── onboarding/       the onboarding flow
└── hooks/                the shared hooks
```

## Authentication

The app never makes an authentication decision on its own. The API is the
only authority for authentication, session creation and session revocation.

- **Email OTP.** The code is requested from `POST /auth/email/otp/request`
  and verified with `POST /auth/email/otp/verify`, which declares
  `client: "mobile"` so the session token comes back in the body.
- **Google and Facebook.** The app opens the provider in a browser session
  and the API redirects to the `aivo://auth/callback` deep link with a
  single-use code. The code is redeemed once against
  `POST /auth/session/exchange`.
- **The session token** is stored in the device keychain with
  `WHEN_UNLOCKED_THIS_DEVICE_ONLY`, never in `AsyncStorage` or
  `localStorage`. It is sent as a bearer credential, because React Native has
  no cookie jar.

The deep link must be present in the `AUTH_MOBILE_ALLOWED_REDIRECTS`
allowlist of the API, otherwise the API rejects the redirect.

## Navigation

Every screen is a file under `src/app`. The `_layout.tsx` files define the
navigators.

```text
src/app/
├── (auth)/         the sign-in and the OTP verification
├── (onboarding)/   the onboarding flow
├── (tabs)/         the home and the explore screens
├── auth/callback   the OAuth deep link
└── nutrition/      the scan, the diary, the recommendations
```
