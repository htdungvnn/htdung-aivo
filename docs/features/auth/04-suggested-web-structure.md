> [AIVO Authentication Feature](README.md) · Part 4 of 4 · [← Previous](03-security-requirements.md)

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

---

[AIVO Authentication Feature](README.md) · Part 4 of 4 · [← Previous](03-security-requirements.md)
