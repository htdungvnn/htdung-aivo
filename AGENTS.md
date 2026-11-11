# AIVO Agent Instructions

## 1. Project Overview

AIVO is a Vietnam-first AI fitness, nutrition, and wellness platform.

AIVO is organized as a Turborepo monorepo.

### Applications

- `apps/mobile` - Expo + React Native
- `apps/web` - Next.js
- `apps/api` - Hono + Cloudflare Workers

### Shared Packages

Shared code belongs under:

`packages/*`

Examples:

- shared types
- validation schemas
- authentication utilities
- database access
- API clients
- configuration
- reusable domain logic
- shared UI when appropriate

### Tooling

- Package manager: `pnpm`
- Monorepo: Turborepo
- Language: TypeScript
- Backend: Hono
- Runtime: Cloudflare Workers
- Mobile: Expo + React Native
- Web: Next.js

---

# 2. Source of Truth

Feature requirements live under:

`docs/features/`

Before implementing any feature:

1. Identify the relevant feature specification.
2. Read the complete feature specification.
3. Read documents referenced by the specification.
4. Read relevant product and architecture documentation.
5. Inspect the existing implementation.
6. Identify affected apps and packages.
7. Identify relevant Cursor rules.
8. Select appropriate Superpowers skills.
9. Select MCP tools only when useful.
10. Create an implementation plan before making substantial changes.

Never implement a feature based only on the user's short prompt when a corresponding specification exists under `docs/features/`.

## Instruction Priority

When instructions conflict, use this priority:

1. Explicit user instruction
2. `docs/features/*`
3. Security requirements
4. Architecture requirements
5. Existing repository conventions
6. General coding conventions

Do not silently override feature requirements.

If requirements remain ambiguous after inspecting documentation and existing code:

- document reasonable assumptions in the implementation plan;
- continue when the assumption is low risk;
- ask the user only when the decision materially affects product behavior, security, data integrity, billing, destructive operations, or public API contracts.

---

# 3. Cursor Rules

Engineering rules are stored under:

`.cursor/rules/`

Important rules include:

- `00-project.mdc`
- `01-architecture.mdc`
- `02-coding.mdc`
- `03-mobile.mdc`
- `05-api.mdc`
- `07-security.mdc`
- `09-workflow.mdc`

Always follow applicable rules.

## Rule Selection

For general development:

- Apply project rules.
- Apply architecture rules.
- Apply coding rules.
- Apply security rules.
- Apply workflow rules.

When modifying:

`apps/mobile/**`

also follow:

`03-mobile.mdc`

When modifying:

`apps/api/**`

also follow:

`05-api.mdc`

When a change affects authentication, authorization, OAuth, OTP, personal information, health information, secrets, sessions, or tokens:

always apply:

`07-security.mdc`

Rules define engineering constraints.

Feature specifications define product behavior.

Do not duplicate large feature requirements inside Cursor rules.

---

# 4. Superpowers Skills

Superpowers skills are available under:

`.cursor/skills/superpowers/`

Available workflows may include:

- `brainstorming`
- `writing-plans`
- `executing-plans`
- `test-driven-development`
- `systematic-debugging`
- `verification-before-completion`
- `requesting-code-review`
- `receiving-code-review`
- `dispatching-parallel-agents`
- `subagent-driven-development`
- `finishing-a-development-branch`
- `using-git-worktrees`
- `diagnosing-superpowers`
- `writing-skills`

Select skills according to the task.

Do not invoke every skill automatically.

Use the smallest set of skills needed to complete the task correctly.

---

# 5. Skill Selection

## New Feature With Complete Specification

When a complete specification already exists under `docs/features/`, use:

1. `writing-plans`
2. `test-driven-development`
3. `executing-plans`
4. `verification-before-completion`
5. `requesting-code-review` for substantial changes

Do not repeat product discovery unnecessarily.

---

## New or Unclear Feature

When requirements are incomplete or significant design decisions remain:

1. `brainstorming`
2. clarify or create the feature specification
3. `writing-plans`
4. `test-driven-development`
5. `executing-plans`
6. `verification-before-completion`
7. `requesting-code-review` when appropriate

Do not use brainstorming to override an already approved specification.

---

## Bug Fix

Use:

1. `systematic-debugging`
2. reproduce the issue
3. identify the root cause
4. create a regression test
5. implement the smallest correct fix
6. `verification-before-completion`

Do not apply speculative fixes before identifying a supported root cause.

---

## Large Feature

For a feature that contains genuinely independent workstreams, consider:

- `dispatching-parallel-agents`
- `subagent-driven-development`

Good candidates include independent:

- mobile implementation
- web implementation
- API implementation
- test implementation
- documentation work

Do not parallelize tasks that:

- modify the same files;
- depend on an unfinished API contract;
- depend on an unfinished database schema;
- require sequential architecture decisions.

---

## Code Review

After substantial implementation:

use:

`requesting-code-review`

When processing feedback:

use:

`receiving-code-review`

Review feedback must be technically validated before being applied.

---

## Branch Completion

Use:

`finishing-a-development-branch`

only after:

- implementation is complete;
- tests pass;
- typecheck passes;
- lint passes;
- build passes when applicable;
- acceptance criteria have been verified.

Do not push, merge, or publish unless explicitly requested.

---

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

---

# 11. Architecture

Maintain this high-level dependency direction:

mobile / web
↓
API client
↓
API
↓
middleware
↓
validation
↓
service / domain
↓
repository
↓
database / external services

Never allow:

mobile → database

or:

browser → private database

Business rules should not be duplicated between:

- mobile
- web
- API

Put reusable business logic in the appropriate domain/shared package.

---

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

---

# 14. Security

AIVO processes potentially sensitive user information, including fitness, nutrition, weight, progress, and wellness information.

Security must be considered part of every relevant feature.

Never:

- commit secrets;
- hardcode credentials;
- log OTP codes;
- log access tokens;
- log refresh tokens;
- expose internal errors directly;
- trust authorization decisions from the client;
- store sensitive credentials in source code.

Authentication features must consider:

- OTP expiration
- OTP attempt limits
- OTP request rate limiting
- OAuth state validation
- redirect allowlists
- session expiration
- session revocation
- token rotation when applicable
- replay protection when applicable

Authentication and authorization are separate concerns.

A valid authenticated user does not automatically have permission to access every resource.

---

# 15. Feature Development Workflow

When asked to implement:

`docs/features/<feature>.md`

follow this process.

## Phase 1: Discover

Read the complete feature specification.

Extract:

- objective
- actors
- user flow
- functional requirements
- acceptance criteria
- API requirements
- data requirements
- security requirements
- UI states
- failure states
- out-of-scope items

Then inspect:

- existing implementation
- related tests
- related shared packages
- API contracts
- database/schema
- relevant configuration

Check the current Git state before substantial changes.

Identify the smallest affected system boundary.

---

# 16. Planning

Use:

`writing-plans`

for substantial features.

The plan should identify:

- apps affected
- packages affected
- files expected to change
- new files expected
- API changes
- database changes
- migrations
- authentication effects
- authorization effects
- security effects
- testing strategy
- MCP tools required
- verification commands
- compatibility risks

Plans should consist of small, verifiable implementation steps.

For substantial features, store implementation plans under:

`docs/plans/`

Suggested format:

`docs/plans/YYYY-MM-DD-<feature-name>.md`

Do not create unnecessary planning documents for trivial changes.

---

# 17. Test-Driven Development

Use:

`test-driven-development`

where practical.

Preferred cycle:

RED
→ GREEN
→ REFACTOR

For each behavior:

1. Write or update the relevant test.
2. Confirm the test fails for the expected reason.
3. Implement the smallest correct change.
4. Run the focused test.
5. Refactor when useful.
6. Run the focused test again.

Tests should validate behavior rather than implementation details whenever practical.

For bug fixes, create a regression test whenever feasible.

---

# 18. Implementation

Use:

`executing-plans`

for planned feature implementation.

Implement incrementally.

Prefer:

small change
→ focused verification
→ next change

over:

large implementation
→ debug everything at the end

Reuse existing:

- components
- schemas
- utilities
- domain services
- repositories
- API clients
- types

Do not introduce a new abstraction when an existing repository pattern already solves the problem.

Do not add dependencies without a concrete need.

---

# 19. Verification

Before claiming completion, use:

`verification-before-completion`

Run the applicable repository checks.

Typical commands:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```
