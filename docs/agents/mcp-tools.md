# MCP tools

> [← AGENTS.md](../../AGENTS.md) · [All agent instructions](README.md)

This file is part of the instructions of the coding agents. The rules of the root `AGENTS.md` always apply.

# 6. MCP Tools

MCP configuration is stored in:

`.cursor/mcp.json`

Core AIVO MCPs:

- Context7
- GitHub
- Cloudflare
- Playwright

MCP selection must be contextual.

Do not call every MCP for every request.

---

# 7. Context7

Use Context7 when current or version-specific library documentation is required.

Typical AIVO technologies include:

- Expo
- React Native
- Next.js
- Hono
- Cloudflare Workers
- TypeScript
- Zod
- testing libraries
- authentication libraries

Use Context7 when:

- introducing a dependency;
- upgrading a dependency;
- using an unfamiliar API;
- behavior is version sensitive;
- repository code does not establish the correct pattern;
- official/current library behavior must be confirmed.

Workflow:

1. Identify the exact library.
2. Determine the relevant version when possible.
3. Retrieve only relevant documentation.
4. Compare documentation with existing repository conventions.
5. Implement using the repository architecture unless incompatible with current documentation.

Do not use Context7 to determine AIVO business requirements.

Business requirements come from `docs/features/`.

---

# 8. GitHub MCP

Use GitHub MCP when working with:

- Issues
- Pull Requests
- repository discussions
- branches
- CI workflows
- GitHub Actions
- review feedback
- repository metadata

Example:

GitHub Issue
→ inspect issue
→ locate feature specification
→ inspect repository
→ create plan
→ implement
→ verify

Reading GitHub context is allowed when required.

Do not automatically:

- create an issue;
- create a PR;
- merge a PR;
- push a branch;
- publish a release;
- comment on behalf of the user.

These actions require explicit user intent.

---

# 9. Cloudflare MCP

Use Cloudflare MCP when the task involves:

- Workers
- D1
- R2
- KV
- Queues
- Durable Objects
- bindings
- environment configuration
- Worker logs
- Cloudflare infrastructure
- Cloudflare deployment
- Cloudflare APIs

Before changing Cloudflare resources:

1. inspect existing configuration;
2. identify the correct project;
3. identify the correct environment;
4. confirm dependencies;
5. use least-privilege access;
6. avoid production changes unless explicitly requested.

Never expose:

- Cloudflare API tokens;
- secrets;
- credentials;
- production session tokens.

Do not deploy or modify production infrastructure unless explicitly requested.

---

# 10. Playwright MCP

Use Playwright for browser-based verification.

Typical scenarios:

- authentication
- email OTP flow
- OAuth redirect
- onboarding
- forms
- navigation
- authorization
- protected routes
- responsive layouts
- error states
- browser regression testing

Verify applicable states:

- initial
- loading
- success
- invalid input
- backend failure
- unauthorized
- forbidden
- empty state
- redirect behavior

When appropriate, verify both desktop and mobile-sized browser viewports.

Do not use Playwright as a replacement for native Expo/React Native testing.
