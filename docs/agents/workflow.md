# Feature development workflow

> [← AGENTS.md](../../AGENTS.md) · [All agent instructions](README.md)

This file is part of the instructions of the coding agents. The rules of the root `AGENTS.md` always apply.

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
pnpm check-types
pnpm test
pnpm build
```
