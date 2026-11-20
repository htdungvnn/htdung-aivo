# OAuth Provider Setup Guide — How the OAuth flow works in AIVO

> [OAuth Provider Setup Guide](README.md) · Part 1 of 2 · [Next →](02-verifying-the-setup.md)

## How the OAuth flow works in AIVO

The mobile app and the web app never talk to Google or Facebook directly.
The API is the only party that holds a client secret.

```text
  User                Mobile / Web app           AIVO API          Google / Facebook
   │                        │                      │                       │
   │  taps "Continue with"  │                      │                       │
   ├───────────────────────►│                      │                       │
   │                        │ GET /auth/oauth/google?client=mobile      │
   │                        │              &redirect=aivo://auth/callback
   │                        ├─────────────────────►│                       │
   │                        │                      │ generate a state     │
   │                        │◄──── 302 to accounts.google.com ──────────┤
   │                        │                      │                       │
   │◄───────────────────────────────────────────────┼───────────────────────┤
   │  grants permission    │                      │                       │
   ├───────────────────────────────────────────────┼───────────────────────►│
   │                        │                      │                       │
   │◄──────── 302 to https://api.../auth/oauth/google/callback?code=…&state=… ─┤
   │                        │                      │◄──────────────────────┤
   │                        │                      │ validate the state    │
   │                        │                      │ exchange the code     │
   │                        │                      │ read the profile      │
   │                        │                      │ create the session    │
   │                        │◄──── 302 to aivo://auth/callback?code=… ────┤
   │  redeems the code     │                      │                       │
   │◄───────────────────────│ POST /auth/session/exchange                │
```

Three consequences shape the whole setup:

**The API is a web application, not a native one.** The client secret is
used by the Worker, so the OAuth client has to be a _Web application_ client
(Google) or a _Web_ platform app (Facebook). A native client id would be
misconfigured.

**The redirect URI belongs to the API, not to the app.** The provider always
redirects to the API, and the API then redirects to the app. This is why the
registered redirect URI is an `https://api…` address and never a deep link.

**The scopes are minimal.** Google gets `openid email profile`, Facebook gets
`email,public_profile`. Both are the basic identity scopes, which is what
lets the app stay in "Testing" mode on Google without a verification review.

---

## The redirect URI

The API builds the callback URL from `AUTH_API_BASE_URL`:

```ts
// apps/api/src/features/auth/oauth/oauth.service.ts
buildRedirectUri(provider: AuthProvider): string {
  return `${this.ctx.config.apiBaseUrl}/auth/oauth/${provider}/callback`;
}
```

So the registered redirect URIs are:

| Provider | Redirect URI (production)                               |
| -------- | ------------------------------------------------------- |
| Google   | `https://api.aivo.website/auth/oauth/google/callback`   |
| Facebook | `https://api.aivo.website/auth/oauth/facebook/callback` |

For a local Worker the base URL is `http://localhost:8787`, so the URI
becomes `http://localhost:8787/auth/oauth/google/callback`. Both providers
accept a localhost redirect URI for development, and Google explicitly
exempts it from the HTTPS requirement.

> **The registered values were out of date until the custom domain was
> attached.** The Google Cloud Console carried the path
> `/auth/google/callback` on the host `api.aivo.website`, while the API
> builds `/auth/oauth/{provider}/callback`. Google rejected the sign-in with
> `redirect_uri_mismatch` until the console was corrected. See
> [Troubleshooting](02-verifying-the-setup.md#redirect_uri_mismatch) for the probe that confirms which
> value a provider actually accepts.

**The redirect URI must match character for character.** Google rejects a
mismatch with `redirect_uri_mismatch`, and Facebook rejects it with
`redirect_uri_mismatch` as well. A trailing slash, a different host or a
different path are all mismatches.

### The production host

The production API is the custom domain `api.aivo.website`, and the web app
is `web.aivo.website`. Both are Worker custom domains of the `aivo.website`
zone, with automatic TLS.

The custom domain is not only cosmetic. The `workers.dev` hostname is shared
infrastructure, and Google requires the domain of a consent screen to be
verified through the Google Search Console before a published app can use it.
A `workers.dev` domain cannot be verified, so an app that stays on it cannot
leave the **Testing** status. A custom domain on the `aivo.website` zone can
be verified, and it can also be moved to another Cloudflare account.

The `workers.dev` address stays available as the fallback during a
migration. Its redirect URI has to remain registered in both provider
consoles as long as it is in use.

### About `workers.dev`

The `workers.dev` hostname is shared infrastructure, and Google requires the
domains of a consent screen to be verified through the Google Search Console
before a published app can use them. The development mode of the OAuth app
does not require the verification, so `workers.dev` works for development and
for the test users.

A custom domain is the better choice for a public launch, because it can be
verified and it can be moved to another Cloudflare account.

---

## Google: the console setup

Google Cloud Console: <https://console.cloud.google.com/apis/credentials>

### Step 1 — Create the project

Create a project, or select the existing one. The project holds the OAuth
credentials, so it is worth naming it after the environment rather than after
a machine.

### Step 2 — Configure the OAuth consent screen

Open **Google Auth Platform → Branding**. The form asks for:

| Field               | Value                              | Why                                           |
| ------------------- | ---------------------------------- | --------------------------------------------- |
| App name            | `AIVO`                             | The name the user sees on the consent screen. |
| User support email  | your address                       | Shown to the user.                            |
| Developer contact   | your address                       | Google uses it to reach you about the app.    |
| App logo            | the AIVO mark                      | Shown on the consent screen.                  |
| Homepage link       | `https://web.aivo.website`         | Must be on an authorized domain.              |
| Privacy policy link | `https://web.aivo.website/privacy` | Shown on the consent screen.                  |
| Authorized domains  | `aivo.website`                     | The domain of the redirect URI.               |

Then open **Data Access** and add the scopes the API actually requests:

```text
openid
https://www.googleapis.com/auth/userinfo.email
https://www.googleapis.com/auth/userinfo.profile
```

Those three are the scopes of the `openid email profile` string that the
provider sends. **Do not add any other scope.** AIVO never reads the user's
Drive, Calendar or Gmail, and an extra scope turns a development app into an
app that needs a Google verification review.

### Step 3 — The publishing status

**Google Auth Platform → Audience** decides who may sign in.

| Setting                   | Who can sign in                                    | Verification                   |
| ------------------------- | -------------------------------------------------- | ------------------------------ |
| **Testing** (the default) | Only the accounts on the test user list, up to 100 | Not required.                  |
| **In production**         | Every Google account                               | Required for sensitive scopes. |

AIVO only requests the basic identity scopes, so the app can stay in
**Testing** for a long time. There is one exception: an app in the Testing
status that requests only `openid`, `email` and `profile` can be used by
_any_ Google account, even one that is not on the test user list. The user
does see a warning banner that the app is unverified.

Add the accounts that sign in during development to **Test users**:

**Google Auth Platform → Audience → Test users → Add users**.

### Step 4 — Create the credentials

**Google Auth Platform → Clients → Create client**.

| Field                    | Value                                                 |
| ------------------------ | ----------------------------------------------------- |
| Application type         | **Web application**                                   |
| Name                     | `AIVO API (production)`                               |
| Authorized redirect URIs | `https://api.aivo.website/auth/oauth/google/callback` |

For a local Worker, add the localhost variant as a second entry:

```text
http://localhost:8787/auth/oauth/google/callback
```

During a migration from the `workers.dev` host, keep that URI registered as
well, so a rollback stays possible:

```text
https://api.htdung-aivo.workers.dev/auth/oauth/google/callback
```

Then click **Create**. The dialog shows the **Client ID** and the **Client
secret**.

> The secret is only shown once. Copy it immediately. If it is lost, delete
> the client and create a new one.

### Step 5 — Copy the values

```text
Client ID      → GOOGLE_CLIENT_ID
Client secret  → GOOGLE_CLIENT_SECRET
```

The client id ends with `apps.googleusercontent.com`. That is normal.

---

## Facebook: the dashboard setup

Meta for Developers: <https://developers.facebook.com/apps>

### Step 1 — Create the app

1. **Create app** → choose the use case **Other** → **Business** app type.
2. Add the product **Facebook Login**.

### Step 2 — The app settings

**App Settings → Basic**:

| Field                | Value                                               |
| -------------------- | --------------------------------------------------- |
| Display name         | `AIVO`                                              |
| App domains          | the API host, without the scheme and without a path |
| Privacy policy URL   | `https://web.aivo.website/privacy`                  |
| Terms of service URL | `https://web.aivo.website/terms`                    |
| Category             | `Health & Fitness`                                  |

`App domains` is the domain of the app, not the domain of the redirect. For
the production API it is `api.aivo.website`.

### Step 3 — The Facebook Login settings

**Facebook Login → Settings → Client OAuth Settings**:

| Field                     | Value                                                                    |
| ------------------------- | ------------------------------------------------------------------------ |
| Valid OAuth redirect URIs | `https://api.aivo.website/auth/oauth/facebook/callback`                  |
|                           | `http://localhost:8787/auth/oauth/facebook/callback` (local development) |

One URI per line. The value must match the redirect URI exactly. During a
migration from the `workers.dev` host, keep that URI registered as well.

### Step 4 — The app secret

**App Settings → Basic → App secret → Show**. The secret is the
`FACEBOOK_CLIENT_SECRET`, and the numeric app id is the
`FACEBOOK_CLIENT_ID`.

### Step 5 — The permissions

The API requests `public_profile`, and it requests `email` only when the
Meta app actually offers it. The requested scopes are read from the
`AUTH_FACEBOOK_SCOPES` binding of the API Worker:

| Permission       | Needs a review? | Why the API needs it                                      |
| ---------------- | --------------- | --------------------------------------------------------- |
| `public_profile` | No              | The display name and the profile picture.                 |
| `email`          | No              | The address of the account, used to create the AIVO user. |

The `email` permission is only granted when the app is in **Live** mode or
when the account is a developer or tester of the app.

> **An app that does not offer `email` breaks the sign-in.** When the
> consent screen receives a scope the app does not offer, Meta answers with
> `Invalid Scopes: email` and then refuses to continue, so the user never
> reaches the AIVO callback. The scope therefore stays off by default and is
> enabled only after the Meta app offers it:
>
> 1. **App Review → Permissions and Features** → find `email` → switch it to
>    **Standard Access** (or request **Advanced Access**).
> 2. Set `AUTH_FACEBOOK_SCOPES` to `public_profile,email` in
>    `apps/api/wrangler.jsonc` and deploy the API.
>
> Without the `email` scope the sign-in still works. Facebook then reports no
> address, and the API creates the AIVO user without one.

The `email` permission is a **read** permission and is granted to every app
that offers Facebook Login. It is not a review item in itself. A permission
that is _missing_ from the app is the problem, and that is what the warning
above describes.

### The Graph API version

The provider talks to the Graph API at a pinned version:

```ts
// apps/api/src/features/auth/oauth/facebook.provider.ts
const AUTHORIZE_URL = "https://www.facebook.com/v21.0/dialog/oauth";
const TOKEN_URL = "https://graph.facebook.com/v21.0/oauth/access_token";
const USERINFO_URL = "https://graph.facebook.com/v21.0/me";
```

Meta removes a Graph API version two years after its release. **v21.0 is
removed on 2027-01-21.** The version therefore has to be bumped before that
date, and the three constants above are the only places that hold it.

The current versions, with their removal dates:

| Version        | Released   | Removed        |
| -------------- | ---------- | -------------- |
| v21.0 (in use) | 2024-10-02 | **2027-01-21** |
| v22.0          | 2025-01-21 | 2027-05-20     |
| v23.0          | 2025-05-29 | 2027-10-08     |
| v24.0          | 2025-10-08 | 2028-02-18     |
| v25.0          | 2026-02-18 | 2028-07-29     |

Bumping the version is a small change, but it has to happen **before** the
removal date, not after: a removed version answers with an error on every
call, which breaks the Facebook sign-in for every user.

### Step 6 — Live mode

Facebook requires an app to be in **Live** mode before real users can sign
in. The switch is in the top bar of the dashboard.

```text
Development mode → only the roles of the app (admins, developers, testers)
Live mode         → every Facebook account
```

To go live, Meta asks for a privacy policy URL and for a review of the
permissions. The review takes a few days.

### Step 7 — The data access review

Meta calls it **App Review** or **Data Access Check**. It asks for:

- a screen recording that shows the login flow;
- the reason for every permission;
- a privacy policy that describes the data.

The recording is made with a test account of the app, in **Development**
mode, because a test account can see the app without a review.

---

## Storing the credentials

The credentials are secrets of the Worker, never files of the repository.

### The deployed Worker

```bash
cd apps/api

pnpm exec wrangler secret put GOOGLE_CLIENT_ID
pnpm exec wrangler secret put GOOGLE_CLIENT_SECRET
pnpm exec wrangler secret put FACEBOOK_CLIENT_ID
pnpm exec wrangler secret put FACEBOOK_CLIENT_SECRET
```

`wrangler secret put` prompts for the value and never echoes it. Each command
creates a new version of the Worker, and the version is live as soon as the
upload finishes.

### The local Worker

```bash
cp apps/api/.dev.vars.example apps/api/.dev.vars
```

Then fill in the four values in `apps/api/.dev.vars`. The file is
git-ignored.

### Verify that the Worker received them

```bash
cd apps/api
pnpm exec wrangler secret list
```

The output lists the names, never the values:

```json
[
  { "name": "AUTH_SESSION_SECRET", "type": "secret_text" },
  { "name": "AUTH_API_BASE_URL", "type": "secret_text" },
  { "name": "EMAIL_FROM", "type": "secret_text" },
  { "name": "GOOGLE_CLIENT_ID", "type": "secret_text" },
  { "name": "GOOGLE_CLIENT_SECRET", "type": "secret_text" }
]
```

A provider that is missing from that list is not registered by the API. The
registration happens in `buildAuthRoutes`, and it needs **both** values:

```ts
// apps/api/src/index.ts
const providers = {
  ...(config.googleClientId && config.googleClientSecret
    ? {
        google: new GoogleProvider({
          clientId: config.googleClientId,
          clientSecret: config.googleClientSecret,
        }),
      }
    : {}),
  ...(config.facebookClientId && config.facebookClientSecret
    ? {
        facebook: new FacebookProvider({
          clientId: config.facebookClientId,
          clientSecret: config.facebookClientSecret,
        }),
      }
    : {}),
};
```

One value alone registers nothing.

---

[OAuth Provider Setup Guide](README.md) · Part 1 of 2 · [Next →](02-verifying-the-setup.md)
