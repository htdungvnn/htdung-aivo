# AIVO Login — Web & Mobile Clients

## Goal

The Stitch screens `AIVO - Đăng nhập (Web Desktop Tối ưu)` and
`AIVO - Đăng nhập (Mobile App Tối ưu)` are implemented as two clients that
share the same API and the same copy.

## Clients

| Client | Stack | Screen | Session store |
| --- | --- | --- | --- |
| Web | Next.js App Router on vinext | `apps/web/app/login/page.tsx` | `localStorage` |
| Mobile | Expo Router | `apps/mobile/src/app/login.tsx` | `expo-secure-store`, `localStorage` on web |

Both clients render the same Vietnamese copy and the same brand mark.

## Shared Packages

- `@aivo/theme` — the colour tokens, the radii, the spacing, the `AivoMark` geometry and the `AivoLogo` lockup.
- `@aivo/i18n` — the Vietnamese dictionary and the error mappers. The API never returns a sentence the user reads.
- `@aivo/auth-client` — the typed HTTP client for the auth endpoints. It is framework agnostic, so the web and the mobile app call the API the same way.

## Brand

The mark comes from the Stitch logo designs. The geometry lives in
`packages/theme`, so both clients draw the same logo.

- `AivoMark` — the icon. A rounded square badge with a solid "A" glyph.
- `AivoLogo` — the full lockup. The badge, the wordmark and the tagline.

The web renders both as inline SVG. The mobile app renders the icon with
`react-native-svg` and the lockup with native text, so the wordmark stays
crisp and picks up the platform font weight.

The brand colour is the orange from the designs.

| Token | Value |
| --- | --- |
| `brand` | `#F97316` |
| `brandLight` | `#FB923C` |

The app icon, the splash image, the favicon and the Android adaptive icon
layers are generated from the same SVG, so the installed app carries the
same logo as the screens.

The web tab icon follows the Next.js file conventions, so the framework
emits the `<link rel="icon">` tags on its own.

```text
apps/web/app/
├── icon.svg        the scalable icon, the first choice for a modern browser
├── favicon.ico     the legacy fallback, 16/32/48 px
└── apple-icon.png  the iOS home screen icon, 180 px
```

## Flow

The client never talks to the provider directly for the token exchange. It
collects the credential, the API verifies it, and the API is the only place
that issues a session.

```text
Email OTP
  request → POST /auth/otp/request → the API mails a 6 digit code
  verify  → POST /auth/otp/verify  → the API returns the session

Google
  the client reads the ID token  → POST /auth/google   → the API verifies it

Facebook
  the client reads the access token → POST /auth/facebook → the API verifies it
```

The mobile app uses `expo-auth-session` and `expo-web-browser` for the
provider flows. The web app uses the Google Identity Services button and the
Facebook SDK.

## Authorization

The session is a short lived bearer token. It is stored per client and
attached to every protected request.

```text
Authorization: Bearer <accessToken>
```

## CORS

The web client runs on `https://aivo.website` and the API runs on
`https://api.aivo.website`, so the API has to allow the browser to call it.

The allowlist lives in `apps/api/src/middleware/cors.middleware.ts` and the
`ALLOWED_ORIGINS` binding in `apps/api/wrangler.jsonc`.

- The production web app is `https://aivo.website`.
- The local development origins are `http://localhost:8788` and `http://localhost:8081`.
- The `ALLOWED_ORIGINS` binding holds the comma separated list. It carries the production origin and the local ones, so the same binding works in development and in production.
- An origin that is not on the list gets no `Access-Control-Allow-Origin` header, so the browser blocks the response.

The middleware never answers with a wildcard, because a wildcard would let
any site read the responses of an authenticated request.

## Routing

The mobile app keeps the login screen outside the tab bar.

```text
app/
├── _layout.tsx      the root Stack, guarded by the AuthGate
├── login.tsx        the login screen
└── (tabs)/
    ├── _layout.tsx  the native tab bar
    ├── index.tsx
    └── explore.tsx
```

The `AuthGate` reads the session before it renders. The root layout sets
`unstable_settings.anchor` to `login`, so a cold start opens the login
screen first. A signed in user is redirected to the tabs, everyone else
stays on the login screen. The wait avoids a flash of the wrong screen on
every cold start.

## Configuration

Every client reads its configuration from an env file, and every file has a
committed example next to it.

```text
apps/api/.dev.vars.example    →  apps/api/.dev.vars
apps/web/.env.example         →  apps/web/.env.local
apps/mobile/.env.example      →  apps/mobile/.env
```

| Variable | Client | Purpose |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | mobile | The API base URL. Defaults to the local API in development and to `https://api.aivo.website` in production. |
| `NEXT_PUBLIC_API_URL` | web | The API base URL. Defaults to the local API in development and to `https://api.aivo.website` in production. |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | web | The Google client id. The button stays disabled without it. |
| `EXPO_PUBLIC_GOOGLE_CLIENT_ID` | mobile | The Google client id. The button stays disabled without it. |
| `NEXT_PUBLIC_FACEBOOK_APP_ID` | web | The Facebook app id. The button stays disabled without it. |
| `EXPO_PUBLIC_FACEBOOK_APP_ID` | mobile | The Facebook app id. The button stays disabled without it. |
| `GOOGLE_CLIENT_ID` | api | The Google client id. The provider is refused without it. |
| `GOOGLE_CLIENT_SECRET` | api | The Google client secret. The provider is refused without it. |
| `FACEBOOK_APP_ID` | api | The Facebook app id. The provider is refused without it. |
| `FACEBOOK_APP_SECRET` | api | The Facebook app secret. The provider is refused without it. |
| `AUTH_SECRET` | api | Signs the access tokens and hashes the OTP codes. |
| `AUTH_EMAIL_FROM` | api | The address the OTP emails are sent from. |

The client ids are public by design. The client secrets stay on the server.

### The API URL follows the build mode

The clients pick the API on their own, so one checkout serves both cases.

| Build | API |
| --- | --- |
| development | `http://localhost:8787` |
| production | `https://api.aivo.website` |

The env file wins over the default. The mode specific files are the way to
point a build somewhere else without editing the code.

```text
apps/web/.env.development.local    only loaded in development
apps/web/.env.local                loaded in every mode
```

A `.env.local` is loaded in production too, so it must not hold a localhost
URL. Leave it empty and let the mode decide, or set the production URL.

### The hosts

| App | Host |
| --- | --- |
| web | `https://aivo.website` |
| api | `https://api.aivo.website` |

### Where each credential belongs

The four provider credentials split into two groups. A client id is public,
so it reaches the browser or the app. A client secret is a secret, so it
stays in the API and is never sent to a client.

| Credential | Public | Lives in |
| --- | --- | --- |
| `GOOGLE_CLIENT_ID` | yes | `apps/api/.dev.vars`, `apps/web/.env.local`, `apps/mobile/.env` |
| `GOOGLE_CLIENT_SECRET` | no | `apps/api/.dev.vars` only |
| `FACEBOOK_APP_ID` | yes | `apps/api/.dev.vars`, `apps/web/.env.local`, `apps/mobile/.env` |
| `FACEBOOK_APP_SECRET` | no | `apps/api/.dev.vars` only |

The value of a client id is the same in all three places, because each side
reads its own env file.

```text
apps/api/.dev.vars          GOOGLE_CLIENT_ID=...        the API checks the provider
                            GOOGLE_CLIENT_SECRET=...    the API proves itself
apps/web/.env.local         NEXT_PUBLIC_GOOGLE_CLIENT_ID=...   the browser starts the flow
apps/mobile/.env            EXPO_PUBLIC_GOOGLE_CLIENT_ID=...   the app starts the flow
```

### Why the API needs both the id and the secret

The client id says which application a credential must belong to. The
client secret proves that the caller owns that application. The API checks
both, so a credential minted for another application is refused.

- Google: the API sends the client id and the client secret with the
  `tokeninfo` request, and the audience that comes back has to match the
  client id.
- Facebook: the API sends the app secret as the `appsecret_proof`, so the
  Graph API only accepts an access token that was minted for this app.

Without the secret the provider answers `PROVIDER_UNAVAILABLE`. A client id
that the browser has but the provider does not recognise makes Google reject
the request with `The given client ID is not found`, and a client id that
the provider knows but that is not registered for the redirect URI fails
after the account chooser. The redirect URI therefore has to match the
client id exactly:

| Client | Redirect URI |
| --- | --- |
| web | `https://aivo.website` |
| web (local) | `http://localhost:8788` |
| mobile | `mobile://login` |

The same URIs have to be registered in the Google Cloud console and in the
Facebook developer app.
