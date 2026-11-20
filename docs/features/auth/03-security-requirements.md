> [AIVO Authentication Feature](README.md) · Part 3 of 4 · [← Previous](02-otp-verification-ui.md) · [Next →](04-suggested-web-structure.md)

# 25. Security Requirements

Authentication endpoints must protect against:

- OTP brute force
- OTP replay
- OTP flooding
- account enumeration
- OAuth CSRF
- malicious redirects
- session fixation
- session theft
- identity-linking account takeover
- excessive authentication requests

The system must:

- validate OAuth `state`
- allowlist redirect destinations
- use HTTPS
- expire login challenges
- expire sessions
- revoke sessions on logout
- rate-limit OTP operations
- validate all external input
- avoid returning internal implementation details

Never log:

```text
OTP
OAuth access token
OAuth refresh token
AIVO session token
client secret
Cloudflare secret
```

---

# 26. Account Enumeration Protection

OTP request responses should not reveal whether an account already exists.

Avoid responses such as:

```text
Email is already registered.
```

Prefer a generic response:

```json
{
  "success": true
}
```

Client messaging:

```text
If the email address is valid, a verification code will be sent.
```

---

# 27. Error Model

Authentication API should expose stable error codes.

Example:

```json
{
  "error": {
    "code": "OTP_INVALID",
    "message": "The verification code is invalid."
  }
}
```

Potential internal/public codes:

```text
INVALID_REQUEST
RATE_LIMITED

OTP_INVALID
OTP_EXPIRED
OTP_ATTEMPTS_EXCEEDED

OAUTH_FAILED
OAUTH_STATE_INVALID

SESSION_INVALID
SESSION_EXPIRED

AUTH_INTERNAL_ERROR
```

Do not expose:

- stack traces
- SQL errors
- provider secrets
- raw OAuth responses
- infrastructure implementation details

---

# 28. Loading States

All authentication operations need loading protection.

Examples:

```text
Continue with Google
→ Connecting...

Continue with Facebook
→ Connecting...

Continue with Email
→ Sending...

Verify
→ Verifying...
```

Disable duplicate submission while the current operation is running.

---

# 29. Authentication State

Client-side state should model at least:

```text
unknown
unauthenticated
authenticating
authenticated
```

Do not initially render protected content before session validation completes.

Example:

```text
Application start
      ↓
    unknown
      ↓
validate session
   ┌──────┴──────┐
   ▼             ▼
valid          invalid
   │             │
   ▼             ▼
authenticated  unauthenticated
```

---

# 30. First Login

When an identity successfully authenticates for the first time:

```text
authenticate
  ↓
identity does not exist
  ↓
create user
  ↓
create identity
  ↓
create session
  ↓
new user?
  ↓
YES
  ↓
onboarding
```

Example response concept:

```json
{
  "user": {
    "id": "user_xxx"
  },
  "isNewUser": true
}
```

The exact session credential transport depends on Web vs Mobile.

### The destination after a sign-in

Both sign-in paths of the Web app end in the signed-in area, and the signed-in
area decides what the user sees:

```text
email OTP
  ↓
POST /auth/email/otp/verify
  ↓
replace /app
  │
Google / Facebook
  ↓
GET /auth/oauth/:provider/callback
  ↓
redirect to the origin of the web app, marked with `?isNewUser=<bool>`
  ↓
replace /app
  │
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

The API never sends the Web client to a page of the app on its own. It sends
the visitor back to the origin of the web app, which is the landing page, and
marks the destination with `isNewUser`. The landing page then moves the
visitor to the signed-in area, and the signed-in area asks the server whether
the onboarding is still owed.

A visitor who only reads the landing page stays there: the redirect happens
only for a destination the API marked.

The rule that decides between the dashboard and the onboarding lives in
`@aivo/onboarding-content`, so the Web and the Mobile client send a user to
the same place.

---

# 31. Existing User

```text
authenticate
  ↓
identity exists
  ↓
load user
  ↓
create session
  ↓
onboarding completed?
     │
 ┌───┴────┐
 ▼        ▼
NO       YES
│         │
▼         ▼
Onboarding Home
```

---

# 32. Redirect Security

OAuth login may receive a desired post-auth destination.

Never redirect blindly to a URL provided by the client.

Allowed destinations must be validated against an allowlist.

Example conceptual destinations:

```text
AIVO Web
AIVO Mobile deep link
approved development callback
```

Reject external/unapproved redirect destinations.

---

# 33. Environment Configuration

Auth configuration should use environment bindings/secrets rather than source-code constants.

Conceptual configuration:

```text
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET

FACEBOOK_CLIENT_ID
FACEBOOK_CLIENT_SECRET

EMAIL_FROM

AUTH_CALLBACK_BASE_URL

SESSION_SECRET
```

Exact names should follow existing AIVO configuration conventions.

Secrets must not be committed.

Environment-specific values should support:

```text
local
development
preview
production
```

---

# 34. Email Delivery Interface

Do not tightly couple Auth Service business logic to one email implementation.

Use an abstraction similar to:

```ts
interface EmailService {
  sendOtp(input: {
    email: string;
    code: string;
    expiresInMinutes: number;
  }): Promise<void>;
}
```

Implementation:

```text
CloudflareEmailService
```

This keeps the authentication domain separated from email delivery infrastructure.

---

# 35. Suggested Backend Structure

Example:

```text
apps/api/src/
├── features/
│   └── auth/
│       ├── auth.routes.ts
│       ├── auth.service.ts
│       ├── auth.repository.ts
│       ├── auth.schemas.ts
│       ├── auth.types.ts
│       │
│       ├── oauth/
│       │   ├── google.provider.ts
│       │   └── facebook.provider.ts
│       │
│       ├── otp/
│       │   ├── otp.service.ts
│       │   └── otp.repository.ts
│       │
│       └── session/
│           ├── session.service.ts
│           └── session.repository.ts
│
├── services/
│   └── email/
│       └── cloudflare-email.service.ts
│
└── middleware/
    └── auth.middleware.ts
```

Adapt this structure to existing repository conventions rather than creating duplicate architecture.

---

# 36. Suggested Mobile Structure

Example:

```text
apps/mobile/
├── app/
│   └── auth/
│       ├── login.tsx
│       └── verify-otp.tsx
│
└── src/
    └── features/
        └── auth/
            ├── components/
            ├── hooks/
            ├── api/
            ├── auth.types.ts
            └── auth.store.ts
```

Exact routing structure should follow the Expo routing/navigation setup already present in the repository.

---

[AIVO Authentication Feature](README.md) · Part 3 of 4 · [← Previous](02-otp-verification-ui.md) · [Next →](04-suggested-web-structure.md)
