# AIVO Authentication Feature

> Status: Implemented
> The endpoints the Worker serves: [`docs/features/api-reference.md`](./api-reference.md#61-the-endpoints-of-the-api)

## 1. Overview

AIVO Authentication provides a unified authentication system for:

- `apps/mobile` - Expo React Native
- `apps/web` - Next.js
- `apps/api` - Hono + Cloudflare Workers

Supported authentication methods:

1. Google OAuth
2. Facebook OAuth
3. Email OTP

AIVO does NOT support:

- Email/password login
- Username/password login
- Apple login
- Magic-link login

Authentication must be handled by the Auth Service in `apps/api`.

Mobile and Web must never implement authentication security logic independently.

---

# 2. Goals

The authentication system must provide:

- Simple login experience
- Same authentication capabilities on Mobile and Web
- Google login
- Facebook login
- Email OTP login
- Secure server-side session management
- Automatic user creation on first successful authentication
- Existing-user login on subsequent authentication
- Logout
- Session validation
- Session expiration and revocation
- Protection against OTP abuse
- OAuth state validation

---

# 3. High-Level Architecture

```text
                    ┌─────────────────┐
                    │      User       │
                    └────────┬────────┘
                             │
               ┌─────────────┴─────────────┐
               │                           │
               ▼                           ▼
      ┌─────────────────┐         ┌─────────────────┐
      │   Mobile App    │         │     Web App     │
      │     Expo        │         │    Next.js      │
      └────────┬────────┘         └────────┬────────┘
               │                           │
               └─────────────┬─────────────┘
                             │
                             ▼
                    ┌─────────────────┐
                    │  AIVO Auth API  │
                    │      Hono       │
                    │ Cloudflare      │
                    │    Workers      │
                    └────────┬────────┘
                             │
              ┌──────────────┼──────────────┐
              │              │              │
              ▼              ▼              ▼
           Google         Facebook       Email OTP
            OAuth           OAuth             │
                                              ▼
                                      Cloudflare Email
                                           Service
                             │
                             ▼
                    ┌─────────────────┐
                    │   User Store    │
                    │ Session Store   │
                    │   OTP Store     │
                    └─────────────────┘
```

---

# 4. Applications

## Mobile

Location:

```text
apps/mobile
```

Technology:

```text
Expo
React Native
TypeScript
```

Responsibilities:

- Render login UI
- Start Google OAuth flow
- Start Facebook OAuth flow
- Submit email address
- Submit OTP
- Store authenticated session using the approved secure storage mechanism
- Restore existing session
- Logout
- Redirect authenticated users into the application

Mobile must NOT:

- generate OTPs
- verify OTPs locally
- contain OAuth client secrets
- create sessions
- determine server-side authorization
- access the user database directly

---

## Web

Location:

```text
apps/web
```

Technology:

```text
Next.js
TypeScript
```

Responsibilities:

- Render login UI
- Redirect to OAuth providers
- Handle authentication redirects through the Auth Service flow
- Submit email address
- Submit OTP
- Restore session
- Logout
- Redirect authenticated users to the application

Web must NOT:

- contain OAuth client secrets
- generate OTPs
- verify OTPs locally
- access the authentication database directly
- trust client-side authentication state as authorization

---

## Auth Service

Location:

```text
apps/api
```

Technology:

```text
Hono
Cloudflare Workers
TypeScript
```

Responsibilities:

- OAuth initiation
- OAuth callback handling
- OAuth state validation
- OAuth code exchange
- OAuth profile retrieval
- Email OTP generation
- OTP hashing/storage
- OTP verification
- User lookup
- User creation
- Identity linking
- Session creation
- Session validation
- Session refresh if implemented
- Logout
- Session revocation
- Rate limiting
- Authentication audit events

---

# 5. Login UI

Both Mobile and Web should expose the same logical authentication options.

Example:

```text
┌──────────────────────────────┐
│                              │
│             AIVO             │
│                              │
│    Your AI Health Coach      │
│                              │
│  ┌────────────────────────┐  │
│  │ Continue with Google   │  │
│  └────────────────────────┘  │
│                              │
│  ┌────────────────────────┐  │
│  │ Continue with Facebook │  │
│  └────────────────────────┘  │
│                              │
│             OR               │
│                              │
│  Email                       │
│  ┌────────────────────────┐  │
│  │ you@example.com        │  │
│  └────────────────────────┘  │
│                              │
│  ┌────────────────────────┐  │
│  │ Continue with Email    │  │
│  └────────────────────────┘  │
│                              │
│  By continuing, you agree    │
│  to the Terms and Privacy    │
│  Policy.                     │
│                              │
└──────────────────────────────┘
```

Login UI must provide:

- Google button
- Facebook button
- Email input
- Continue button
- loading state
- validation state
- API error state
- Terms of Service link
- Privacy Policy link

Do NOT display:

- Password input
- Forgot Password
- Confirm Password
- Apple login

---

# 6. Google Authentication

## Flow

```text
User
  ↓
Continue with Google
  ↓
AIVO Auth API
  ↓
Generate OAuth state
  ↓
Redirect to Google
  ↓
User grants permission
  ↓
Google callback
  ↓
AIVO Auth API
  ↓
Validate OAuth state
  ↓
Exchange authorization code
  ↓
Retrieve verified identity
  ↓
Find or create AIVO user
  ↓
Create AIVO session
  ↓
Redirect back to Web/Mobile
```

The client must not perform trusted authentication decisions based purely on data received directly from the OAuth provider.

The server must validate the OAuth callback.

---

# 7. Facebook Authentication

## Flow

```text
User
  ↓
Continue with Facebook
  ↓
AIVO Auth API
  ↓
Generate OAuth state
  ↓
Redirect to Facebook
  ↓
User grants permission
  ↓
Facebook callback
  ↓
AIVO Auth API
  ↓
Validate OAuth state
  ↓
Exchange authorization code
  ↓
Retrieve identity
  ↓
Find or create AIVO user
  ↓
Create AIVO session
  ↓
Redirect back to Web/Mobile
```

OAuth state must be:

- cryptographically random
- short-lived
- validated exactly once where practical
- bound to the login transaction

---

# 8. Email OTP Authentication

Email authentication is passwordless.

## Step 1 - Enter Email

User enters:

```text
hello@example.com
```

Client calls:

```http
POST /auth/email/otp/request
```

Example:

```json
{
  "email": "hello@example.com"
}
```

---

# 9. OTP Creation

The Auth Service must:

1. Normalize the email address.
2. Validate email format.
3. Check rate limits.
4. Generate a cryptographically secure OTP.
5. Store only a protected representation of the OTP where possible.
6. Associate OTP with the normalized email/login challenge.
7. Set an expiration time.
8. Send the OTP through the configured Cloudflare email service.
9. Return a generic successful response.

Recommended defaults:

```text
OTP length:       6 digits
Expiration:       5 minutes
Max attempts:     5
Resend cooldown:  60 seconds
Single use:       Yes
```

These values should be configurable rather than scattered through application code.

---

# 10. OTP Email

Example email:

```text
Subject: Your AIVO verification code

Your AIVO verification code is:

482921

This code expires in 5 minutes.

If you did not request this code, you can ignore this email.

AIVO
```

Do not include unnecessary health or personal information in authentication emails.

---

# 11. OTP Verification UI

After OTP request succeeds:

```text
┌──────────────────────────────┐
│                              │
│      Check your email        │
│                              │
│  We sent a verification      │
│  code to:                    │
│                              │
│  hello@example.com           │
│                              │
│  Verification code           │
│                              │
│  ┌─┐ ┌─┐ ┌─┐ ┌─┐ ┌─┐ ┌─┐   │
│  │ │ │ │ │ │ │ │ │ │ │ │   │
│  └─┘ └─┘ └─┘ └─┘ └─┘ └─┘   │
│                              │
│  ┌────────────────────────┐  │
│  │        Verify          │  │
│  └────────────────────────┘  │
│                              │
│  Resend code in 00:60        │
│                              │
│  Change email                │
│                              │
└──────────────────────────────┘
```

UI must support:

- 6-digit OTP
- paste
- auto-advance when appropriate
- loading state
- invalid OTP state
- expired OTP state
- resend OTP
- resend countdown
- change email

Do not expose attempt counters if doing so unnecessarily reveals server security policy.

---

# 12. OTP Verification API

Client sends:

```http
POST /auth/email/otp/verify
```

Example:

```json
{
  "email": "hello@example.com",
  "code": "482921"
}
```

Server must:

1. Validate request schema.
2. Normalize email.
3. Locate active OTP challenge.
4. Verify challenge has not expired.
5. Verify attempt limit has not been exceeded.
6. Securely compare OTP.
7. Increment failed attempts when appropriate.
8. Invalidate OTP after successful verification.
9. Find or create the associated user.
10. Mark the email identity as verified.
11. Create a session.
12. Return authentication result.

An OTP must never be reusable after successful verification.

---

# 13. API Design

Suggested endpoints:

```text
POST /auth/email/otp/request
POST /auth/email/otp/verify

GET  /auth/oauth/google
GET  /auth/oauth/google/callback

GET  /auth/oauth/facebook
GET  /auth/oauth/facebook/callback

GET  /auth/session
POST /auth/logout
```

If refresh tokens are part of the chosen session design:

```text
POST /auth/session/refresh
```

Do not introduce refresh tokens unless the selected authentication architecture needs them.

---

# 14. User Model

Core user example:

```ts
type User = {
  id: string;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;

  createdAt: string;
  updatedAt: string;
};
```

OAuth-provider-specific identity information should not be tightly embedded into the core User record.

Use a separate identity model.

---

# 15. Identity Model

Example:

```ts
type AuthIdentity = {
  id: string;

  userId: string;

  provider: "google" | "facebook" | "email";

  providerUserId: string;

  email: string | null;

  emailVerified: boolean;

  createdAt: string;
  updatedAt: string;
};
```

This allows one AIVO user to eventually have multiple identities.

Example:

```text
AIVO User
   │
   ├── Google identity
   │
   ├── Facebook identity
   │
   └── Email identity
```

---

# 16. Identity Linking

Do not automatically merge accounts solely because two identity providers return the same unverified email address.

A verified email can participate in controlled account linking according to the approved account-linking policy.

Account linking must prevent account takeover.

Initial implementation may keep linking conservative.

If safe linking cannot be established, treat identities separately until an authenticated linking flow is implemented.

---

# 17. OTP Challenge Model

Conceptual model:

```ts
type OtpChallenge = {
  id: string;

  email: string;

  codeHash: string;

  expiresAt: string;

  attempts: number;

  consumedAt: string | null;

  createdAt: string;
};
```

Never store plaintext OTP values longer than required to deliver the email.

Never log:

```text
code
codeHash
```

---

# 18. Session Model

Conceptual model:

```ts
type Session = {
  id: string;

  userId: string;

  expiresAt: string;

  revokedAt: string | null;

  createdAt: string;
  updatedAt: string;
};
```

Session design must support:

- expiration
- revocation
- logout
- server-side user lookup

Do not rely only on:

```text
isLoggedIn = true
```

stored by the client.

The server is the authority for authentication state.

---

# 19. Web Session Security

For Web, prefer secure cookie-based session transport where compatible with the final architecture.

Cookie security requirements should include:

```text
HttpOnly
Secure
SameSite
```

with values selected according to the actual domain and OAuth redirect architecture.

Do not make authentication tokens available to browser JavaScript unless required by the selected architecture.

Do not store sensitive long-lived authentication tokens in `localStorage`.

---

# 20. Mobile Session Security

For Mobile:

Use the secure storage mechanism selected by the mobile architecture.

Do not store sensitive authentication credentials in plain AsyncStorage.

Mobile API requests:

```text
Mobile
  ↓
authenticated request
  ↓
AIVO API
  ↓
validate session
  ↓
authorize request
```

---

# 21. Auth Middleware

Protected API routes should use authentication middleware.

Example conceptual flow:

```text
Request
  ↓
Auth Middleware
  ↓
Read session credential
  ↓
Validate session
  ↓
Load user/auth context
  ↓
Route handler
```

Example context:

```ts
type AuthContext = {
  userId: string;
  sessionId: string;
};
```

Routes must not trust a client-supplied:

```json
{
  "userId": "..."
}
```

for resource ownership.

Use authenticated server context.

---

# 22. Logout

Endpoint:

```http
POST /auth/logout
```

Flow:

```text
User
  ↓
Logout
  ↓
API
  ↓
Revoke session
  ↓
Clear/remove client credential
  ↓
Return to Login
```

Logout must invalidate the relevant server-side session where server-side sessions are used.

---

# 23. Session Restore

When Mobile/Web starts:

```text
Application starts
  ↓
Check existing session
  ↓
GET /auth/session
  ↓
Valid?
   ├── YES → authenticated application
   └── NO  → login
```

Do not determine authentication only from cached user data.

---

# 24. Rate Limiting

Rate limiting is mandatory for OTP endpoints.

Protect at minimum:

```text
POST /auth/email/otp/request
POST /auth/email/otp/verify
```

Consider limits by:

- normalized email
- IP address
- login challenge/session

The implementation must balance abuse protection with shared-network users.

Do not rely exclusively on IP address.

OAuth endpoints should also include appropriate abuse protections.

---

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

# 37. Suggested Web Structure

Example:

```text
apps/web/
├── app/
│   └── auth/
│       ├── login/
│       └── verify/
│
└── src/
    └── features/
        └── auth/
            ├── components/
            ├── api/
            ├── hooks/
            └── auth.types.ts
```

Follow the existing Next.js routing structure.

---

# 38. Shared Types

Share stable cross-application contracts when useful.

Example:

```text
packages/
├── types/
└── validation/
```

Suitable shared contracts include:

```text
RequestOtpInput
VerifyOtpInput
AuthUser
AuthErrorCode
```

Do not share server implementation details with clients.

---

# 39. Testing

## API Unit Tests

Test:

- email normalization
- OTP generation contract
- OTP verification
- OTP expiration
- OTP attempt limit
- consumed OTP rejection
- session creation
- session expiration
- logout/revocation
- OAuth state validation
- redirect allowlist
- identity lookup/linking rules

---

## API Integration Tests

Test:

```text
request OTP
→ verify OTP
→ user creation
→ session creation
```

And:

```text
existing identity
→ login
→ new session
```

Also test:

```text
invalid OTP
expired OTP
reused OTP
rate limited OTP
invalid OAuth state
invalid redirect
expired session
revoked session
```

---

## Web Tests

Test:

- login page rendering
- email validation
- OTP screen
- invalid OTP UI
- expired OTP UI
- resend behavior
- successful login redirect
- logout
- protected-route behavior

Use Playwright for critical browser flows.

---

## Mobile Tests

Test:

- login screen
- email validation
- OTP screen
- successful authentication state
- invalid session behavior
- logout

Native authentication flows should also be verified on supported development devices before release.

---

# 40. Acceptance Criteria

## Login Screen

- [ ] Web login UI exists
- [ ] Mobile login UI exists
- [ ] Google login is available
- [ ] Facebook login is available
- [ ] Email OTP login is available
- [ ] Password login is not available
- [ ] Apple login is not available

## Email OTP

- [ ] User can enter an email
- [ ] Invalid email is rejected
- [ ] OTP can be requested
- [ ] OTP email is sent through the configured Cloudflare email service
- [ ] OTP expires
- [ ] OTP attempts are limited
- [ ] OTP request is rate-limited
- [ ] OTP resend is rate-limited
- [ ] Invalid OTP is rejected
- [ ] Expired OTP is rejected
- [ ] Consumed OTP cannot be reused
- [ ] Valid OTP authenticates the user

## Google

- [ ] User can start Google login
- [ ] OAuth state is validated
- [ ] Successful callback authenticates user
- [ ] First login creates the required identity/user
- [ ] Existing identity reuses the existing user

## Facebook

- [ ] User can start Facebook login
- [ ] OAuth state is validated
- [ ] Successful callback authenticates user
- [ ] First login creates the required identity/user
- [ ] Existing identity reuses the existing user

## Session

- [ ] Successful authentication creates a session
- [ ] Session can be restored
- [ ] Invalid session is rejected
- [ ] Expired session is rejected
- [ ] Logout revokes the session
- [ ] Protected API routes validate authentication

## Security

- [ ] No OAuth client secret exists in client code
- [ ] OTP values are not logged
- [ ] Authentication tokens are not logged
- [ ] OTP endpoint rate limiting is implemented
- [ ] OAuth state validation is implemented
- [ ] Redirect destinations are validated
- [ ] Server performs authorization independently of client state

---

# 41. Out of Scope

The initial authentication feature does NOT include:

- Password login
- Password reset
- Forgot password
- Apple login
- Phone OTP
- SMS authentication
- Passkeys
- MFA
- Enterprise SSO
- Anonymous accounts
- Admin authentication
- Social account unlinking UI

Account-linking UX may be implemented later if required.

---

# 42. Implementation Workflow

Cursor should use the AIVO workflow defined in:

`AGENTS.md`

Default skill flow:

```text
Read this specification
        ↓
Inspect repository
        ↓
writing-plans
        ↓
test-driven-development
        ↓
executing-plans
        ↓
verification-before-completion
        ↓
requesting-code-review
```

Use Context7 when current library/provider documentation is required.

Use Cloudflare MCP for relevant Cloudflare bindings, email integration, Worker configuration, or infrastructure inspection.

Use Playwright for Web login-flow verification.

Use GitHub MCP only when GitHub context or an explicitly requested GitHub action is relevant.

Do not deploy, modify production infrastructure, push, or merge without explicit user instruction.

---

# 43. Definition of Done

Authentication is complete when:

- Google login works on required clients
- Facebook login works on required clients
- Email OTP works
- Email delivery works through the configured Cloudflare service
- First login creates the correct AIVO user/identity
- Existing users can log in again
- Session restoration works
- Logout works
- OTP protections are implemented
- OAuth protections are implemented
- Relevant API tests pass
- Relevant Web tests pass
- Relevant Mobile tests pass
- TypeScript typecheck passes
- Lint passes
- Relevant builds pass
- Critical Web login flow is verified with Playwright
- Security review finds no blocking issue
- No credentials or authentication secrets are exposed
- Documentation matches actual implementation
