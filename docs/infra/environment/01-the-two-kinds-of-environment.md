# Environment Setup Guide — The two kinds of environment

> [Environment Setup Guide](README.md) · Part 1 of 2 · [Next →](02-how-a-value-reaches-the-code.md)

## The two kinds of environment

AIVO runs the same code in several environments. Two things differ between
them, and they are configured in two different ways.

|            | Configuration source                     | Who reads it                  | Example                    |
| ---------- | ---------------------------------------- | ----------------------------- | -------------------------- |
| **Server** | Cloudflare Worker bindings and secrets   | The running Worker            | `AUTH_SESSION_SECRET`      |
| **Client** | Environment files, inlined at build time | The browser or the app bundle | `EXPO_PUBLIC_AIVO_API_URL` |

The distinction matters because of **who can read the value**:

- A Worker secret never leaves the Worker. It is set with
  `wrangler secret put` and is stored encrypted inside Cloudflare.
- A client variable is inlined into the JavaScript bundle. Anyone with the
  bundle can read it. A client variable is therefore always a public value:
  a base URL, a deep link, a build variant. Never put a secret in one.

The rule that follows from it:

> If a value has to be secret, it belongs to the API, not to a client.

---

## The file layout

Every environment file comes in a pair: a tracked **example** file that
documents the variables, and a git-ignored **local** file that holds the real
values. The example files are the single source of truth for "which variables
exist"; the local files are what the code actually reads.

| Tracked file                 | Local file               | Read by         | Holds                                  |
| ---------------------------- | ------------------------ | --------------- | -------------------------------------- |
| `.env.example`               | `.env.local`             | the Turbo tasks | the public addresses of the workspace  |
| `apps/api/.dev.vars.example` | `apps/api/.dev.vars`     | `wrangler dev`  | the secrets of the local Worker        |
| `apps/mobile/.env.example`   | `apps/mobile/.env.local` | the Expo CLI    | the public addresses of the mobile app |
| `apps/web/.env.example`      | `apps/web/.env.local`    | Vite            | the public address of the web app      |

The local files are never tracked. `git check-ignore` confirms it:

```bash
git check-ignore -v .env.local apps/api/.dev.vars \
  apps/mobile/.env.local apps/web/.env.local
```

### Which file does which tool read?

This is the part that trips people up, because the tools do not agree.

```text
┌──────────────────────────────────────────────────────────────┐
│ Turbo (pnpm dev, lint, test, build)                          │
│   reads  .env.local   at the workspace root                  │
│   → for the workspace level addresses (AIVO_API_URL, …)      │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ wrangler dev (apps/api)                                      │
│   reads  apps/api/.dev.vars  (not .env.local!)               │
│   → for the secrets and the bindings of the local Worker     │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ expo start / expo run:ios (apps/mobile)                      │
│   reads  apps/mobile/.env.local, .env.local, .env            │
│   → for the EXPO_PUBLIC_* variables of the app bundle        │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ vite dev / vite build (apps/web)                             │
│   reads  apps/web/.env.local, .env.local, .env               │
│   → for the NEXT_PUBLIC_* variables of the client bundle     │
└──────────────────────────────────────────────────────────────┘
```

`wrangler dev` reads **only** `.dev.vars`. A secret placed in
`apps/api/.env.local` is invisible to the local Worker. This is a deliberate
difference from Vite and the Expo CLI, and it keeps the Worker secrets in one
dedicated file.

### The loading order

The Expo CLI and Vite load several files. The later file wins:

```text
.env.<mode>.local   ← highest priority
.env.local
.env.<mode>
.env                ← lowest priority
```

The mode is `development` for `expo start` and `vite dev`, and `production`
for a release build. The `test` mode deliberately skips `.env.local`, so the
tests of a checkout behave the same for everyone.

Two more rules hold for both tools:

- **The shell environment wins over every file.** A variable that is already
  exported wins over the value in the file:

  ```bash
  EXPO_PUBLIC_AIVO_API_URL=https://api.example.com pnpm --filter mobile start
  ```

- **A change requires a restart.** The variables are read when the bundler
  starts and inlined into the bundle. Editing a file while the dev server
  runs has no effect until it is restarted.

---

## Setup from a clean checkout

```bash
# 1. Install the dependencies.
pnpm install

# 2. Create every local file from its tracked template.
cp .env.example .env.local
cp apps/api/.dev.vars.example apps/api/.dev.vars
cp apps/mobile/.env.example apps/mobile/.env.local
cp apps/web/.env.example apps/web/.env.local

# 3. Generate a session secret for the local Worker and put it into
#    apps/api/.dev.vars.
openssl rand -base64 48
```

Step 3 replaces the empty `AUTH_SESSION_SECRET=` line of
`apps/api/.dev.vars` with the generated value:

```bash
cd apps/api
sed -i '' "s|^AUTH_SESSION_SECRET=.*|AUTH_SESSION_SECRET=$(openssl rand -base64 48)|" .dev.vars
```

**Every environment needs its own session secret.** The secret hashes the
OTPs, the session tokens, the OAuth state and the exchange codes. A secret
that is shared between the local Worker and the deployed Worker lets a value
that was produced in one environment be replayed in the other. Generate one
per environment and never copy it around.

After this, the mobile and the web app work against the deployed API, and no
local API has to run for UI work:

```bash
pnpm --filter mobile start
pnpm --filter web dev
```

---

## The mobile app in the development mode

This is the default configuration of the repository, and it is the reason the
mobile app needs no local API.

The Auth Service already runs on the Cloudflare Worker. The development mode
of the app therefore points at the deployed address instead of at a local
port:

```text
apps/mobile/.env.local

EXPO_PUBLIC_AIVO_API_URL=https://api.aivo.website
EXPO_PUBLIC_AIVO_REDIRECT_URI=aivo://auth/callback
EXPO_PUBLIC_APP_VARIANT=development
```

### What this means in practice

| Question                       | Answer                                            |
| ------------------------------ | ------------------------------------------------- |
| Does the app need a local API? | No. It calls the deployed Worker.                 |
| Do local accounts exist?       | No. The app signs in against the real accounts.   |
| Do local D1 migrations matter? | Only for API work, not for the app.               |
| Does an OAuth login work?      | Yes, if the provider is configured on the Worker. |

### The deep link

`EXPO_PUBLIC_AIVO_REDIRECT_URI` is the deep link the Auth Service redirects
to after a successful OAuth login:

```text
aivo://auth/callback?code=<single-use code>
```

The app redeems the code once against `POST /auth/session/exchange` and
stores the session token in the device keychain.

The value **must** be present in the `AUTH_MOBILE_ALLOWED_REDIRECTS`
allowlist of the API. Otherwise the API rejects the post-authentication
redirect:

```jsonc
// apps/api/wrangler.jsonc
"vars": {
  "AUTH_MOBILE_ALLOWED_REDIRECTS": "aivo://auth/callback"
}
```

A deep link that is not in the allowlist is not a security problem, because
the API rejects it. It is a usability problem: the user lands on a broken
screen after a successful login.

### The scheme

The `aivo` scheme comes from `app.json`:

```jsonc
{
  "expo": {
    "scheme": "aivo",
  },
}
```

Changing the scheme means changing the value of
`EXPO_PUBLIC_AIVO_REDIRECT_URI` **and** the allowlist of the API, and it
means rebuilding the native app. A change to the scheme alone is not enough.

### The build variants

`EXPO_PUBLIC_APP_VARIANT` mirrors the value of the `env` block of the
matching profile in `apps/mobile/eas.json`:

```text
development   expo start, expo run:ios
preview       eas build --profile preview
production    eas build --profile production
```

The three EAS profiles carry the API URL and the deep link as well, so a
cloud build and a local run talk to the same service:

```jsonc
// apps/mobile/eas.json
"development": {
  "env": {
    "EXPO_PUBLIC_APP_VARIANT": "development",
    "EXPO_PUBLIC_AIVO_API_URL": "https://api.aivo.website",
    "EXPO_PUBLIC_AIVO_REDIRECT_URI": "aivo://auth/callback"
  }
}
```

### A local API instead of the deployed one

To work against a local Worker instead, point the variable at the local
port and run the Worker:

```bash
# apps/mobile/.env.local
EXPO_PUBLIC_AIVO_API_URL=http://localhost:8787
```

```bash
pnpm --filter api dev
```

Two things change with a local API:

- The accounts live in the local D1, so the local migrations have to be
  applied: `pnpm --filter api db:migrate:local`.
- The OAuth callback URLs change with the base URL, so the redirect URI that
  is registered in the Google Cloud Console and in the Meta dashboard has to
  match `http://localhost:8787`.

An iOS simulator reaches `localhost` directly. An Android emulator reaches
the host machine at `10.0.2.2` instead.

---

## The API Worker

### The local Worker

The local Worker reads `apps/api/.dev.vars`:

```text
apps/api/.dev.vars

AUTH_SESSION_SECRET=<generated>
AUTH_API_BASE_URL=http://localhost:8787
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
FACEBOOK_CLIENT_ID=
FACEBOOK_CLIENT_SECRET=
EMAIL_FROM=no-reply@mail.aivo.website
```

The variables fall into three groups.

**Required.** `AUTH_SESSION_SECRET` hashes the OTPs, the session tokens, the
OAuth state and the exchange codes. `AUTH_API_BASE_URL` builds the OAuth
callback URLs and decides whether the session cookie carries the `Secure`
attribute. Without them the authentication does not work at all.

**Optional, and they enable a feature.** A provider is only registered when
both of its values are present:

| Values                                          | Effect                      |
| ----------------------------------------------- | --------------------------- |
| `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET`     | The Google button works.    |
| `FACEBOOK_CLIENT_ID` + `FACEBOOK_CLIENT_SECRET` | The Facebook button works.  |
| `EMAIL_FROM`                                    | The OTP email is delivered. |

Without them the API answers with `INVALID_REQUEST` ("Unsupported sign-in
provider") or `AUTH_INTERNAL_ERROR`, because the provider was never
configured. That is the expected behaviour, not a bug.

The console setup that produces the two provider credentials is documented in
[oauth-setup.md](../oauth-setup/README.md).

**Tunable.** The vision models of the food scan and the image size limit are
plain values that can be changed without touching the code.

### The deployed Worker

The deployed Worker reads its configuration from Cloudflare, not from a file.
The secret files are written with `wrangler secret put`:

```bash
cd apps/api

# The HMAC secret. Generate a fresh one for every environment.
openssl rand -base64 48
pnpm exec wrangler secret put AUTH_SESSION_SECRET

# The public base URL of the deployment.
pnpm exec wrangler secret put AUTH_API_BASE_URL

# The sender address of the OTP emails.
pnpm exec wrangler secret put EMAIL_FROM

# The OAuth providers.
pnpm exec wrangler secret put GOOGLE_CLIENT_ID
pnpm exec wrangler secret put GOOGLE_CLIENT_SECRET
pnpm exec wrangler secret put FACEBOOK_CLIENT_ID
pnpm exec wrangler secret put FACEBOOK_CLIENT_SECRET
```

The provider credentials come from the Google Cloud Console and from the Meta
dashboard. The full walkthrough is in [oauth-setup.md](../oauth-setup/README.md).

`wrangler secret put` prompts for the value and never echoes it. Each command
creates a new version of the Worker, and the version becomes live as soon as
the upload finishes.

To see what the deployed Worker currently carries:

```bash
pnpm exec wrangler secret list
pnpm exec wrangler deployments list
```

The plain values — the lifetimes, the attempt limit, the cookie name and the
redirect allowlists — live in `apps/api/wrangler.jsonc` and are deployed with
the Worker.

### The OTP email

`EMAIL_FROM` must be an address on a domain that is enabled for Email
Sending in the Cloudflare account:

```bash
pnpm exec wrangler email sending list
pnpm exec wrangler email sending settings mail.aivo.website
```

The domain needs its DKIM, SPF and DMARC records. `wrangler email sending
dns get <domain>` prints them.

### A secret that is missing

A missing secret produces a generic error, because the API never exposes its
internal state:

```json
{
  "error": {
    "code": "AUTH_INTERNAL_ERROR",
    "message": "Something went wrong. Please try again."
  }
}
```

The way to find the cause is the Worker log, not the response:

```bash
pnpm exec wrangler tail
```

---

## The web app

The web app talks to the API with the session cookie, so it needs the API
address and the origin of the web app to be in the API's allowlist:

```text
apps/web/.env.local

NEXT_PUBLIC_AIVO_API_URL=https://api.aivo.website
```

```jsonc
// apps/api/wrangler.jsonc
"vars": {
  "AUTH_WEB_ALLOWED_REDIRECTS": "https://web.aivo.website,https://web.htdung-aivo.workers.dev,http://localhost:5173,http://localhost:3000"
}
```

The origin of the web app has to be in `AUTH_WEB_ALLOWED_REDIRECTS`. The
value is the allowlist of the post-authentication redirect. The CORS
allowlist is its own value, `AUTH_WEB_ALLOWED_ORIGINS`, so a redirect path
added later never silently widens the origins the browser client may call
from; when that value is absent, CORS falls back to the redirect allowlist.

The deployed API serves both the local web app and the deployed one, so both
origins have to be listed. A missing origin does not produce an error: the
redirect falls back to the first entry of the allowlist, which sends the
visitor to the first entry after a sign-in. The first entry is therefore the
production web app, never a local development origin.

The value is inlined into the client bundle at build time, so a deployment
without `NEXT_PUBLIC_AIVO_API_URL` ships a bundle that calls
`http://localhost:8787` and fails on every request. The release pipeline
exports it; see [CICD.md](../cicd/README.md) section 8.

---

[Environment Setup Guide](README.md) · Part 1 of 2 · [Next →](02-how-a-value-reaches-the-code.md)
