# OAuth Provider Setup Guide — Verifying the setup

> [OAuth Provider Setup Guide](README.md) · Part 2 of 2 · [← Previous](01-how-the-oauth-flow-works-in-aivo.md)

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
> (`docs/features/auth/README.md`), so the path is `/auth/oauth/{provider}/callback`.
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

---

[OAuth Provider Setup Guide](README.md) · Part 2 of 2 · [← Previous](01-how-the-oauth-flow-works-in-aivo.md)
