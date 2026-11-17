# AI Model Routing — Implementation Plan

**Goal:** Implement Phase 1 (MVP) of `docs/features/ai-routing.md`: a central
AI model registry, a cost-first model router, the feature policies, the
fallback chain, the JSON validation, the usage logging, the token and the cost
tracking, and the AI Gateway integration.

**Architecture:** The routing logic is pure and lives in a new shared package
`packages/ai`: the model registry, the tiers, the feature policies, the cost
estimation and the candidate selection. The execution lives in
`apps/api/src/features/ai/`: the router talks to the Workers AI binding, runs
the fallback chain, validates the output of every attempt and records the
usage in D1. Every feature that needs an inference today — the nutrition
scan, the coach, the schedule and the weekly report — goes through the router
instead of calling a model directly.

**Tech Stack:** Hono 4 + Cloudflare Workers + D1 + Zod 4 + Vitest (API); plain
TypeScript + Vitest (`packages/ai`).

**Spec:** `docs/features/ai-routing.md`

---

## Global Constraints

- The model identifiers and the prices live in configuration, never in the
  business logic of a feature. §5, §43, §51, §52.
- A feature asks for a logical tier, never for a model identifier. §27, §51.
- The router picks the cheapest model that satisfies the capabilities, the
  quality threshold and the context of the request. §6, §37.
- The output of a model is never an application contract: it is validated
  before it is used, and an invalid answer is treated as no answer. §36.
- The fallback chain is finite: at most `maxAttempts` attempts per request.
  §54.
- A failing inference never breaks the core functionality: the deterministic
  wording stays in place. §55.
- Only task-specific context is sent to a model. No token, no OTP, no raw
  unrelated history. §56.
- Prices are estimates that must be refreshable without a change of the
  business logic, and a manual override must always exist. §52.

---

## Review Focus

1. A request whose cheapest model answers something invalid ends up on a
   stronger model, and a request whose cheapest model answers well never pays
   for a stronger one.
2. A request whose capabilities no configured model satisfies fails cleanly
   and never calls a model that cannot do the job.
3. A request that exceeds its cost budget never runs on a model above the
   budget.
4. The registry never leaks a model identifier into a feature: a feature only
   ever names a tier.
5. A failing usage write never fails the inference the user asked for.

---

## Task 1: The Shared Routing Package (`packages/ai`)

**Files:**
- Create: `packages/ai/package.json`
- Create: `packages/ai/tsconfig.json`
- Create: `packages/ai/eslint.config.mjs`
- Create: `packages/ai/vitest.config.ts`
- Create: `packages/ai/src/types.ts`
- Create: `packages/ai/src/registry.ts`
- Create: `packages/ai/src/registry.test.ts`
- Create: `packages/ai/src/cost.ts`
- Create: `packages/ai/src/cost.test.ts`
- Create: `packages/ai/src/policy.ts`
- Create: `packages/ai/src/policy.test.ts`
- Create: `packages/ai/src/router.ts`
- Create: `packages/ai/src/router.test.ts`
- Create: `packages/ai/src/index.ts`

**Interfaces:**
- Produces: `AiFeature`, `AiTask`, `AiCapability`, `AiComplexity`,
  `AiLatency`, `AiQuality`, `AiModelTier`, `AiBudget`, `AiRequest`,
  `AiRouteRequest`, `AiModelDefinition`, `AiModelRegistry`,
  `AiModelRegistryOptions`, `createAiModelRegistry`, `findAiModel`,
  `AiPolicy`, `AiFeaturePolicies`, `AI_FEATURE_POLICIES`,
  `AI_ESCALATION_LADDER`, `AI_BUDGET_TIERS`, `resolveAiPolicy`,
  `estimateAiTokens`, `estimateAiCost`, `AiCandidate`,
  `selectAiCandidates`.

## Task 2: The Model Configuration (`apps/api`)

**Files:**
- Create: `apps/api/src/features/ai/ai-models.config.ts`
- Create: `apps/api/src/features/ai/ai.config.ts`
- Create: `apps/api/src/features/ai/ai.config.test.ts`

**Interfaces:**
- Consumes: `AiModelDefinition`, `createAiModelRegistry`, `AiModelRegistry`.
- Produces: `DEFAULT_AI_MODELS`, `AiConfig`, `resolveAiConfig`.

## Task 3: The Usage Persistence (`apps/api`)

**Files:**
- Create: `apps/api/migrations/0009_aivo_ai_usage.sql`
- Modify: `apps/api/src/db/types.ts`
- Create: `apps/api/src/db/repositories/ai-usage.repository.ts`
- Modify: `apps/api/test/fakes/memory.ts`

**Interfaces:**
- Produces: `AiUsageRow`, `CreateAiUsageInput`, `AiUsageRepository`.

## Task 4: The Router (`apps/api`)

**Files:**
- Create: `apps/api/src/features/ai/ai.router.ts`
- Create: `apps/api/src/features/ai/ai.router.test.ts`

**Interfaces:**
- Consumes: `AiRouteRequest`, `AiPolicy`, `selectAiCandidates`,
  `estimateAiCost`, `AiUsageRepository`.
- Produces: `AiRouterRequest`, `AiRouterResult`, `AiAcceptance`,
  `AiFailureReason`, `AiModelRouter`, `createAiRouter`.

## Task 5: The Features Go Through The Router (`apps/api`)

**Files:**
- Modify: `apps/api/src/features/nutrition/nutrition.config.ts`
- Modify: `apps/api/src/features/nutrition/scan/cloudflare-vision.provider.ts`
- Modify: `apps/api/src/features/nutrition/scan/cloudflare-vision.provider.test.ts`
- Modify: `apps/api/src/features/nutrition/scan/food-vision.provider.ts`
- Modify: `apps/api/src/features/coach/coach.config.ts`
- Modify: `apps/api/src/features/coach/ai.provider.ts`
- Modify: `apps/api/src/features/coach/ai.provider.test.ts`
- Modify: `apps/api/src/features/schedule/schedule.config.ts`
- Modify: `apps/api/src/features/schedule/schedule.ai.provider.ts`
- Modify: `apps/api/src/features/weekly-report/weekly-report.config.ts`
- Modify: `apps/api/src/features/weekly-report/weekly-report.ai.provider.ts`
- Modify: `apps/api/src/index.ts`

**Interfaces:**
- Consumes: `AiModelRouter`.
- Produces: nothing new; the four providers keep their public shape.

## Task 6: The Documentation

**Files:**
- Create: `docs/features/ai-routing-implementation.md`
- Modify: `docs/infra/environment.md`
- Modify: `apps/api/.dev.vars.example`
- Modify: `apps/api/wrangler.jsonc`
- Modify: `apps/api/README.md`
