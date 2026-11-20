# AIVO Authentication Feature

> Status: Implemented
> The endpoints the Worker serves: [`docs/features/api-reference/README.md`](../api-reference/README.md#61-the-endpoints-of-the-api)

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

## Contents

This document is split into 4 parts. Every section links to its place.

### [Part 1 — 2. Goals](01-goals.md)

- [2. Goals](01-goals.md#2-goals)
- [3. High-Level Architecture](01-goals.md#3-high-level-architecture)
- [4. Applications](01-goals.md#4-applications)
- [5. Login UI](01-goals.md#5-login-ui)
- [6. Google Authentication](01-goals.md#6-google-authentication)
- [7. Facebook Authentication](01-goals.md#7-facebook-authentication)
- [8. Email OTP Authentication](01-goals.md#8-email-otp-authentication)
- [9. OTP Creation](01-goals.md#9-otp-creation)
- [10. OTP Email](01-goals.md#10-otp-email)

### [Part 2 — 11. OTP Verification UI](02-otp-verification-ui.md)

- [11. OTP Verification UI](02-otp-verification-ui.md#11-otp-verification-ui)
- [12. OTP Verification API](02-otp-verification-ui.md#12-otp-verification-api)
- [13. API Design](02-otp-verification-ui.md#13-api-design)
- [14. User Model](02-otp-verification-ui.md#14-user-model)
- [15. Identity Model](02-otp-verification-ui.md#15-identity-model)
- [16. Identity Linking](02-otp-verification-ui.md#16-identity-linking)
- [17. OTP Challenge Model](02-otp-verification-ui.md#17-otp-challenge-model)
- [18. Session Model](02-otp-verification-ui.md#18-session-model)
- [19. Web Session Security](02-otp-verification-ui.md#19-web-session-security)
- [20. Mobile Session Security](02-otp-verification-ui.md#20-mobile-session-security)
- [21. Auth Middleware](02-otp-verification-ui.md#21-auth-middleware)
- [22. Logout](02-otp-verification-ui.md#22-logout)
- [23. Session Restore](02-otp-verification-ui.md#23-session-restore)
- [24. Rate Limiting](02-otp-verification-ui.md#24-rate-limiting)

### [Part 3 — 25. Security Requirements](03-security-requirements.md)

- [25. Security Requirements](03-security-requirements.md#25-security-requirements)
- [26. Account Enumeration Protection](03-security-requirements.md#26-account-enumeration-protection)
- [27. Error Model](03-security-requirements.md#27-error-model)
- [28. Loading States](03-security-requirements.md#28-loading-states)
- [29. Authentication State](03-security-requirements.md#29-authentication-state)
- [30. First Login](03-security-requirements.md#30-first-login)
- [31. Existing User](03-security-requirements.md#31-existing-user)
- [32. Redirect Security](03-security-requirements.md#32-redirect-security)
- [33. Environment Configuration](03-security-requirements.md#33-environment-configuration)
- [34. Email Delivery Interface](03-security-requirements.md#34-email-delivery-interface)
- [35. Suggested Backend Structure](03-security-requirements.md#35-suggested-backend-structure)
- [36. Suggested Mobile Structure](03-security-requirements.md#36-suggested-mobile-structure)

### [Part 4 — 37. Suggested Web Structure](04-suggested-web-structure.md)

- [37. Suggested Web Structure](04-suggested-web-structure.md#37-suggested-web-structure)
- [38. Shared Types](04-suggested-web-structure.md#38-shared-types)
- [39. Testing](04-suggested-web-structure.md#39-testing)
- [40. Acceptance Criteria](04-suggested-web-structure.md#40-acceptance-criteria)
- [41. Out of Scope](04-suggested-web-structure.md#41-out-of-scope)
- [42. Implementation Workflow](04-suggested-web-structure.md#42-implementation-workflow)
- [43. Definition of Done](04-suggested-web-structure.md#43-definition-of-done)
