# Rules and skills

> [← AGENTS.md](../../AGENTS.md) · [All agent instructions](README.md)

This file is part of the instructions of the coding agents. The rules of the root `AGENTS.md` always apply.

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
