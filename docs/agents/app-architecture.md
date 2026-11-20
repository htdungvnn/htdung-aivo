# Mobile and API architecture

> [← AGENTS.md](../../AGENTS.md) · [All agent instructions](README.md)

This file is part of the instructions of the coding agents. The rules of the root `AGENTS.md` always apply.

# 12. Mobile Architecture

For:

`apps/mobile/**`

use Expo and React Native conventions already established in the repository.

Prefer:

screen
→ component
→ hook
→ API client
→ API

Keep screens thin.

Avoid putting significant business logic directly inside React components.

Always consider:

- loading state
- error state
- empty state
- offline/network failure
- keyboard behavior
- safe areas
- Android behavior
- iOS behavior

Prefer Expo-supported APIs unless there is a documented reason to use native code.

---

# 13. API Architecture

For:

`apps/api/**`

prefer:

route
→ middleware
→ validation
→ service
→ repository

Routes should remain thin.

Routes should primarily handle:

- request extraction
- validation
- authentication context
- service invocation
- response mapping

Complex business logic belongs in services/domain modules.

Database access belongs in repositories or equivalent data-access modules.

Validate all external input.

Never trust client-provided:

- user IDs
- roles
- ownership
- permissions
- subscription state

Server-side authorization is mandatory.
