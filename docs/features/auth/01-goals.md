> [AIVO Authentication Feature](README.md) · Part 1 of 4 · [Next →](02-otp-verification-ui.md)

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

[AIVO Authentication Feature](README.md) · Part 1 of 4 · [Next →](02-otp-verification-ui.md)
