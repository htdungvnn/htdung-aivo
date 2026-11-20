> [AIVO Authentication Feature](README.md) · Part 2 of 4 · [← Previous](01-goals.md) · [Next →](03-security-requirements.md)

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

[AIVO Authentication Feature](README.md) · Part 2 of 4 · [← Previous](01-goals.md) · [Next →](03-security-requirements.md)
