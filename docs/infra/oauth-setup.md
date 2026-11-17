# OAuth Provider Setup Guide

This guide configures the two OAuth providers of AIVO: **Google** and
**Facebook**.

Neither provider is configured in the repository yet. A provider only becomes
active when the API has both of its credentials, so until they are set, the
sign-in screen shows the button but the API answers with
`INVALID_REQUEST` ("Unsupported sign-in provider").

```text
GOOGLE_CLIENT_ID     + GOOGLE_CLIENT_SECRET     → the Google button works
FACEBOOK_CLIENT_ID   + FACEBOOK_CLIENT_SECRET   → the Facebook button works
```

The scopes the Facebook consent screen asks for are read from the
`AUTH_FACEBOOK_SCOPES` binding of the API Worker. It is a plain variable, not
a secret, and it lives in `apps/api/wrangler.jsonc`.

The environment variables themselves are documented in
[environment.md](./environment.md). This document is the human checklist that
produces those values.

---

## Table of contents

1. [How the OAuth flow works in AIVO](#how-the-oauth-flow-works-in-aivo)
2. [The redirect URI](#the-redirect-uri)
3. [Google: the console setup](#google-the-console-setup)
4. [Facebook: the dashboard setup](#facebook-the-dashboard-setup)
5. [Storing the credentials](#storing-the-credentials)
6. [Verifying the setup](#verifying-the-setup)
7. [Troubleshooting](#troubleshooting)
8. [The Facebook account linking problem](#the-facebook-account-linking-problem)

---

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
> [Troubleshooting](#redirect_uri_mismatch) for the probe that confirms which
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

## Verifying the setup

### The provider is registered

```bash
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' \
  'https://api.aivo.website/auth/oauth/google?client=mobile&redirect=aivo://auth/callback'
```

A `302` to `accounts.google.com` means the provider is configured. A `400`
means it is not.

### The redirect URI is accepted

The `Location` header of that response carries the `redirect_uri` the API
sent. It has to be the exact value that is registered in the console.

```text
https://api.aivo.website/auth/oauth/google/callback
```

### The state is stored and consumed

The API stores a hashed OAuth state before it redirects to the provider:

```bash
cd apps/api
pnpm exec wrangler d1 execute aivo --remote \
  --command "SELECT provider, client, expires_at, consumed_at FROM auth_oauth_state ORDER BY created_at DESC LIMIT 5"
```

A row with `consumed_at` set means a login completed. A row without it means
the login was started but the callback never arrived.

### The identity is created

```bash
pnpm exec wrangler d1 execute aivo --remote \
  --command "SELECT provider, provider_user_id, email, email_verified FROM auth_identity ORDER BY created_at DESC LIMIT 5"
```

A Google identity has `email_verified = 1`. A Facebook identity has
`email_verified = 0`, because Facebook does not expose a trustworthy
verification flag.

### The sign-in works on the device

The mobile app opens the provider in a browser session and reads the
single-use code from the `aivo://auth/callback` deep link. The web app
receives the session cookie directly.

---

## Troubleshooting

### `redirect_uri_mismatch`

The redirect URI of the request does not match a registered one. Google and
Facebook both reject the request before the user sees anything.

Check three things, in this order:

1. **The registered value.** It must be the URL of the _API callback_, not
   the URL of the app and not the deep link:

   ```text
   https://api.aivo.website/auth/oauth/google/callback
   ```

2. **The base URL of the API.** The redirect URI is derived from
   `AUTH_API_BASE_URL`. A Worker that runs with the default
   `http://localhost:8787` sends a localhost redirect URI, which does not
   match the production registration.

   ```bash
   cd apps/api && pnpm exec wrangler secret list
   ```

3. **The exact characters.** A trailing slash, an uppercase host, `http`
   instead of `https` or a different path are all mismatches. Google does not
   accept wildcards.

#### Reading the error Google returns

The error page of Google carries the offending value in its query string. The
`authError` parameter is a base64 encoded protobuf, so it decodes with one
command:

```bash
python3 - <<'PY'
import base64, sys

raw = sys.argv[1]
raw += "=" * (-len(raw) % 4)
print(base64.urlsafe_b64decode(raw).decode("utf8", "replace"))
PY
```

The decoded text names the `redirect_uri` that the request carried, which is
the fastest way to confirm that the API and the console disagree.

#### Finding a registered redirect URI without the console

Google answers an authorization request with a redirect to
`accounts.google.com/signin/oauth/error`, and the error code is in the query
string of that URL. The mismatch can therefore be confirmed with a single
request, and a candidate URI can be tested the same way:

```bash
cd apps/api
CID=$(grep '^GOOGLE_CLIENT_ID=' .dev.vars | cut -d= -f2-)

probe() {
  enc=$(python3 -c "import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1],safe=''))" "$1")
  out=$(curl -s -o /dev/null -w '%{redirect_url}' \
    "https://accounts.google.com/o/oauth2/v2/auth?client_id=$CID&redirect_uri=$enc&response_type=code&scope=openid%20email%20profile&state=t")
  if echo "$out" | grep -q 'authError='; then
    echo "MISMATCH  $1"
  else
    echo "ACCEPTED  $1"
  fi
}

probe "https://api.aivo.website/auth/oauth/google/callback"
```

Facebook does not answer the same way: it shows a login page before it
validates the redirect URI. The reliable probe is the token exchange, which
rejects an unregistered URI with `Không thể tải URL` and accepts a registered
one with `Invalid verification code format`:

```bash
cd apps/api
FID=$(grep '^FACEBOOK_CLIENT_ID=' .dev.vars | cut -d= -f2-)
FSEC=$(grep '^FACEBOOK_CLIENT_SECRET=' .dev.vars | cut -d= -f2-)

enc=$(python3 -c "import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1],safe=''))" \
  "https://api.aivo.website/auth/oauth/facebook/callback")
curl -s "https://graph.facebook.com/v21.0/oauth/access_token?client_id=$FID&client_secret=$FSEC&redirect_uri=$enc&code=dummy"
```

> **The AIVO production client used to be registered with the path
> `/auth/google/callback`, not `/auth/oauth/google/callback`.** The API
> builds the callback from `AUTH_API_BASE_URL` and the route spec
> (`docs/features/auth.md`), so the path is `/auth/oauth/{provider}/callback`.
> The console now carries that path. The Email OTP flow is unaffected by a
> provider registration.

### The consent screen says "This app is not verified"

The app is in the **Testing** publishing status. The warning is expected and
does not block a sign-in.

Add the account to the test user list, or accept the warning. The app can
stay in Testing indefinitely, because it only requests the basic identity
scopes.

### The provider answers with `invalid_client`

The client secret is wrong, or it belongs to a different client id. The
secret is shown only once, at the creation of the client. If it was lost,
delete the client and create a new one.

### The provider answers with `redirect_uri_mismatch` on the token exchange

The redirect URI that is sent with the code exchange must be the same one
that was sent with the authorization request. The API uses the same
`buildRedirectUri` for both, so this only happens when `AUTH_API_BASE_URL`
changed between the start and the callback.

### The sign-in loops back to the login screen

The session was created but the client did not keep it. On the mobile app the
token comes back in the body of `POST /auth/email/otp/verify` and in the
body of `POST /auth/session/exchange`. On the web app it comes back as an
HttpOnly cookie.

Check that the client asks for `client=mobile` on the OAuth start URL. The
API decides between the body token and the cookie by that parameter.

### Facebook returns no email

The `email` permission was not granted. It is only returned when the app is
in Live mode or the account is a developer or tester of the app.

A Facebook account without an email is still a valid sign-in. The API
creates the user without an email address, and the user can add one later.

### The consent screen says "Invalid Scopes: <scope>"

The API asked Meta for a scope the app does not offer. Meta refuses to
continue the consent flow, so the user never reaches the AIVO callback.

The scopes are read from the `AUTH_FACEBOOK_SCOPES` binding of the API
Worker:

```bash
# Read the scopes the live Worker asks for
cd apps/api && pnpm exec wrangler versions view
```

| Scope in the warning | Cause                                                     | Fix                                                                  |
| -------------------- | --------------------------------------------------------- | -------------------------------------------------------------------- |
| `email`              | The Meta app does not offer the `email` permission.       | Remove `email` from `AUTH_FACEBOOK_SCOPES`, or enable it in the app. |
| any other scope      | A scope in the binding does not exist for Facebook Login. | Use only the scopes the app offers.                                  |

The Graph API reports the granted scopes of a sign-in:

```bash
# The scopes of a token that was issued by the consent screen
curl -s "https://graph.facebook.com/v21.0/debug_token?input_token=<token>&access_token=<app_id>|<app_secret>"
```

The `scopes` array of the answer lists exactly what the app offered.

### The consent screen says "Không thể tải URL"

The URL of the app does not belong to the app. Meta loads the privacy policy
of the app to show the data use, and the answer is empty when the app has no
reachable privacy policy.

Check the two URLs in **App Settings → Basic**:

| Field                | Value                              |
| -------------------- | ---------------------------------- |
| Privacy policy URL   | `https://web.aivo.website/privacy` |
| Terms of service URL | `https://web.aivo.website/terms`   |

Both URLs must answer with `200`, and the host of both URLs must be listed
in **App domains** of the same screen. The AIVO web app serves these two
pages at `/privacy` and `/terms`.

The Meta API cannot repair this. It answers
`Changing app settings through API calls has been disabled for this app`, so
the settings have to be changed in the dashboard.

---

## The Facebook account linking problem

Facebook always reports `email_verified = false`, so a Facebook identity
never links to an existing account. A user who signed up with an email OTP
and then signs in with Facebook therefore gets a **second account**, and a
user who signed in with Google and then tries Facebook gets a second account
too.

This is the intended behaviour of the identity service, and it is the correct
default: an unverified email must never link two accounts, because a
provider account that merely _claims_ an address would otherwise be able to
take over the account that owns it.

The consequence is that the AIVO user sees two accounts with two separate
onboarding states and two separate nutrition diaries. That is a product
problem rather than a security problem, and it has to be solved explicitly
before the launch.

The options, in the order they should be considered:

1. **Let the user link the accounts explicitly**, after they are signed in,
   with a verification of the email address they want to link. The
   verification proves that the user controls the address, which is exactly
   what the provider does not prove.
2. **Ask Facebook for the verified email flag.** Facebook does not expose it
   through the basic profile, and there is no API that returns it for a
   personal account. This option is not available.
3. **Use the Google provider as the linking path.** A user who has a Google
   account with a verified address can link through it. This is a variant of
   the first option.

Until one of them is implemented, the behaviour of the API is the safe one,
and the documentation of the sign-in screen should not promise a single
account across the providers.
