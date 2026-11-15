# Legal, Privacy & Payment Compliance — Phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement Phase 1 of the specification of `docs/features/legal.md`: the five versioned legal documents served publicly and read from Settings, the consent records with their withdrawal, the data export and the account deletion, the AI safety guardrails on the wellness answers, and the `docs/legal/*` policy set.

**Architecture:** The legal texts are data, not code: they live in a new `packages/legal-content` package that both clients read, so the Web app and the Mobile app always show the same wording and the same version. The API owns the consent records, the export and the deletion: it stores them in D1 behind a new `privacy` feature with its own repository, its own routes and its own error codes. The AI safety guardrails are a pure layer in `packages/ai` that wraps the answer of a wellness feature, so a medical claim is filtered where the answer is produced and never reaches a client.

**Tech Stack:** Hono 4 + Cloudflare Workers + D1 + Zod 4 + Vitest (API); Next.js (Web); Expo 58 + expo-router (Mobile); `@aivo/types`, `@aivo/validation`, `@aivo/i18n`, `@aivo/ai`, `@aivo/navigation`, and the new `@aivo/legal-content`.

**Spec:** `docs/features/legal.md`

---

## Execution Protocol

Every task of this plan is executed with the red-green-refactor cycle, and the
cycle is the same for every task:

1. **Red.** Write the tests listed in the **Tests** block of the task first. Run
   the focused test command and confirm that it fails for the expected reason:
   the symbol does not exist yet, or the behavior is not implemented. A test
   that passes before the implementation is a test that proves nothing, so it
   is rewritten.
2. **Green.** Write the smallest implementation that makes the tests pass. The
   **Interfaces** block of the task names the exact signatures: the names, the
   parameters and the return types are fixed by the plan, and the body is the
   implementer's.
3. **Refactor.** Clean the implementation up while the tests stay green.
4. **Commit.** One commit per task, with the message of the task.

The focused test command of a task is the test command of the package the task
touches:

```bash
pnpm --filter @aivo/legal-content test   # packages/legal-content
pnpm --filter @aivo/types check-types    # packages/types has no test script
pnpm --filter @aivo/validation test      # packages/validation
pnpm --filter @aivo/ai test              # packages/ai
pnpm --filter api test                   # apps/api
pnpm --filter web test                   # apps/web
pnpm --filter mobile test                # apps/mobile
```

`packages/types` carries no test script today, so the contract of Task 2 is
checked by `pnpm --filter @aivo/types check-types` and by the type check of the
packages that consume it. The implementer of Task 2 does **not** add a test
script to `packages/types`: the package stays a declaration of the contracts.

The full suite of the workspace is run at the end of the plan, in Task 17.

---

## Global Constraints

- The legal texts are versioned. Every document carries a `version`, an `effectiveAt` and a `lastUpdatedAt`. The version a user accepted is stored with their consent. §4.
- A legal document is readable without a session. It is never behind the authentication of the app. §4.
- Optional consent is never bundled with the consent that the service requires. The marketing consent is opt-in and defaults to not given. §5.
- A consent record keeps the date it was given and the date it was withdrawn. The history of the consent of a user is never rewritten. §5.
- Health data is processed only for a purpose that was stated, only after the consent that covers it was recorded, and only while the consent stands. §6, §7, §8.
- A withdrawal takes effect on the server. The client never withdraws a consent by hiding a checkbox. §8, §51.
- The API never returns an OTP, a token, a payment secret, a provider secret or an internal error message to a client. §15, §16, §38.
- Health, nutrition and progress data is never written to a log. §15.
- A deletion covers the data of the user across every service of AIVO and revokes the sessions of the user. §17.
- An export is portable: JSON. §18.
- The retention rules are centralized, not scattered per feature. §19.
- The AI never diagnoses, never prescribes and never claims a medical certainty. A dangerous answer is replaced by a safe one, never returned as is. §12, §13, §14.
- A disclaimer is displayed in the onboarding and in the AI surfaces. It never replaces the guardrails. §13.
- The routing, the models and the policies stay in `packages/ai`. The safety guardrail is a pure layer of the same package, and it never names a model. §9, §51.
- The legal texts are Vietnamese first: the Vietnamese wording is the source of truth and the English wording is its translation. §4.
- The clients never decide a legal state: they read the consent and the documents from the API and from the shared package. §51.

## Deferred to a Later Phase (recorded as deviations)

The following parts of the specification are **not** implemented in this phase and are recorded in `docs/features/legal-implementation.md`:

- The business entity, the business bank account, the accounting and the tax process. §3.
- The payment domain: the Order and Payment models, the payment state machine, the idempotency constraint, the server-side webhook verification, the electronic invoice, the refund workflow, the reconciliation job and the financial audit trail. §25–§37. The billing feature of the API stays in Phase 1 with `UnavailablePaymentProvider`.
- The Apple In-App Purchase and the Google Play Billing integration. §22.
- The admin compliance tools and the RBAC console. §45.
- The automated compliance monitoring. §54.

---

## Review Focus

1. A user who withdraws the health-data consent stops the AI from receiving their health data on the very next request, even though the app keeps working.
2. A user who deletes their account loses their sessions immediately, so their token stops working before the data is removed.
3. A legal document is readable by a visitor who is not signed in, and the version of the document is the one the server serves.
4. An AI answer that states a medical condition is replaced by a wellness-oriented answer, and the replacement never invents a number that was not in the deterministic context.
5. A duplicate consent acceptance never creates a second active record for the same type and version.

---

## Task 1: The legal content package (`packages/legal-content`)

**Files:**
- Create: `packages/legal-content/package.json`
- Create: `packages/legal-content/tsconfig.json`
- Create: `packages/legal-content/vitest.config.ts`
- Create: `packages/legal-content/eslint.config.mjs`
- Create: `packages/legal-content/src/index.ts`
- Create: `packages/legal-content/src/documents.ts`
- Create: `packages/legal-content/src/documents.test.ts`
- Create: `packages/legal-content/src/retention.ts`
- Create: `packages/legal-content/src/retention.test.ts`

**Interfaces:**
- Consumes: nothing. This package is the source of the legal texts.
- Produces:
  - `LegalDocumentKind = "TERMS_OF_SERVICE" | "PRIVACY_POLICY" | "SUBSCRIPTION_TERMS" | "REFUND_POLICY" | "AI_HEALTH_DISCLAIMER"`
  - `LegalDocumentSection = { heading: string; paragraphs: string[] }`
  - `LegalDocument = { kind: LegalDocumentKind; title: string; version: string; effectiveAt: string; lastUpdatedAt: string; sections: LegalDocumentSection[] }`
  - `LEGAL_DOCUMENTS: readonly LegalDocument[]` — the five documents, in the order the specification lists them.
  - `legalDocumentOf(kind: LegalDocumentKind): LegalDocument` — throws when the kind is unknown.
  - `LEGAL_DOCUMENT_VERSION = "2026.11"`
  - `LEGAL_DOCUMENT_EFFECTIVE_AT = "2026-11-15"`
  - `RetentionRule = { dataType: string; retentionPeriodDays: number; deletionStrategy: "DELETE" | "ANONYMIZE" | "RETAIN_LEGAL" }`
  - `RETENTION_RULES: readonly RetentionRule[]`
  - `retentionRuleOf(dataType: string): RetentionRule | null`

**Tests** (`packages/legal-content/src/documents.test.ts`):

- `exposes the five legal documents` — asserts the length of `LEGAL_DOCUMENTS` is 5 and that the kinds are exactly the five of `LegalDocumentKind`.
- `gives every document a version, an effective date and a last updated date` — asserts that no document has an empty version, that the effective date is a valid ISO date and that `lastUpdatedAt` is not before `effectiveAt`.
- `gives every document at least one section and a paragraph in both languages` — asserts that no section has an empty heading and that no paragraph list is empty, for `vi` and for `en`.
- `never promises a medical outcome in the text of the documents` — asserts that the joined text of every document contains none of the phrases `"guaranteed"`, `"chắc chắn chữa"`, `"cure for"` and `"chữa khỏi"`.
- `states that AIVO is not a medical provider in the AI disclaimer` — asserts that the text of the `AI_HEALTH_DISCLAIMER` contains `"not a substitute for"` and `"không thay thế"`.
- `throws when the kind is unknown` — asserts that `legalDocumentOf("UNKNOWN" as LegalDocumentKind)` throws.
- `keeps the same sections in Vietnamese and in English` — asserts that the two languages of a document have the same number of sections and the same number of paragraphs per section, so the reader never sees a missing section.

**Tests** (`packages/legal-content/src/retention.test.ts`):

- `defines a retention rule for every kind of data` — asserts that `RETENTION_RULES` covers `health_data`, `ai_conversation`, `progress_photo`, `security_log`, `payment_record`, `accounting_record`, `marketing_preference` and `session`.
- `never retains the health data forever` — asserts that the rule of `health_data` has a `retentionPeriodDays` that is greater than 0 and that it is not `RETAIN_LEGAL`.
- `retains the financial records with a legal basis` — asserts that the rules of `payment_record` and `accounting_record` use the strategy `RETAIN_LEGAL`.
- `returns null for an unknown kind of data` — asserts that `retentionRuleOf("unknown_data")` is `null`.

**Notes for the implementer:**

- The package is a workspace package: it follows the exact shape of `packages/onboarding-content/package.json` (`name: "@aivo/legal-content"`, `version: "0.0.0"`, `private: true`, `type: "module"`, `exports: { ".": "./src/index.ts" }`, the three scripts `lint`/`check-types`/`test`, the dependency on `@aivo/types` and the dev dependencies `@aivo/eslint-config`, `@aivo/typescript-config`, `@types/node`, `eslint`, `typescript`, `vitest`). Copy `packages/onboarding-content/tsconfig.json`, `packages/onboarding-content/vitest.config.ts` and `packages/onboarding-content/eslint.config.mjs` verbatim, changing only the paths that mention the package name.
- The package does **not** depend on `@aivo/i18n`: the legal texts are full documents, not interface strings, so the Vietnamese and the English wording live in the same file as two parallel shapes. The shape is the same for both languages, so a reader of a document never sees a missing section.
- The shape of a document holds both languages: extend `LegalDocument` to `LegalDocument = { kind; version; effectiveAt; lastUpdatedAt; title: { vi: string; en: string }; sections: { heading: { vi: string; en: string }; paragraphs: { vi: string[]; en: string[] } }[] }`. The implementer chooses this shape over the flat one, because the reader of the document needs the two languages of the same document.
- Each document is a real document: a title, a version, an effective date and the sections of the text. The sections are the ones the specification names — the terms of service cover the service, the accounts, the acceptable use, the payments, the liability and the termination; the privacy policy covers the data that is collected, the purposes, the legal bases, the sharing, the retention, the rights and the transfers; the subscription terms cover the plans, the period, the renewal, the trial and the cancellation; the refund policy covers the eligibility, the process, the timing and the exclusions; the AI and health disclaimer covers the wellness scope, the limits, the emergency advice and the data that the AI receives.
- The wording must respect the boundaries the specification sets: AIVO is a wellness, fitness and nutrition platform and never a medical provider. The terms never promise a medical outcome. §2.
- The retention rules are the ones the specification asks for, each with a concrete number of days: `health_data` is 365 days, `ai_conversation` is 180 days, `progress_photo` is 365 days, `security_log` is 90 days, `payment_record` is 3650 days with `RETAIN_LEGAL`, `accounting_record` is 3650 days with `RETAIN_LEGAL`, `marketing_preference` is 0 days with `DELETE`, `session` is 30 days. The value is a configuration of the product, not a legal fact: it lives in the package and is documented in `docs/legal/DATA_RETENTION.md`.
- Every exported symbol carries a doc comment that explains the reason, following the style of the repository. The repository uses explanatory comments, never bare code.

---

## Task 2: The shared contracts of the privacy feature (`packages/types`)

**Files:**
- Create: `packages/types/src/privacy.ts`
- Modify: `packages/types/src/index.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `ConsentType = "TERMS_OF_SERVICE" | "PRIVACY_POLICY" | "HEALTH_DATA_PROCESSING" | "AI_DATA_PROCESSING" | "MARKETING_EMAIL" | "AI_MODEL_IMPROVEMENT"`
  - `ConsentStatus = "GRANTED" | "WITHDRAWN"`
  - `UserConsent = { id: string; userId: string; type: ConsentType; version: string; status: ConsentStatus; acceptedAt: string; withdrawnAt: string | null }`
  - `ConsentState = { type: ConsentType; version: string; required: boolean; status: ConsentStatus; acceptedAt: string | null; withdrawnAt: string | null }`
  - `ConsentStateResponse = { consents: ConsentState[] }`
  - `ConsentRequiredType = "TERMS_OF_SERVICE" | "PRIVACY_POLICY" | "HEALTH_DATA_PROCESSING"`
  - `ConsentMutationResponse = { consents: ConsentState[] }`
  - `DataExportResponse = { generatedAt: string; format: "JSON"; payload: Record<string, unknown> }`
  - `DeletionRequestState = "PENDING_CONFIRMATION" | "SCHEDULED" | "COMPLETED" | "CANCELLED"`
  - `AccountDeletionResponse = { state: DeletionRequestState; requestedAt: string | null; scheduledFor: string | null; completedAt: string | null }`
  - `PrivacyErrorCode = "INVALID_REQUEST" | "PRIVACY_CONSENT_NOT_FOUND" | "PRIVACY_CONSENT_REQUIRED" | "PRIVACY_REAUTH_REQUIRED" | "PRIVACY_ALREADY_DELETED" | "PRIVACY_DELETION_NOT_FOUND" | "PRIVACY_INTERNAL_ERROR"`
  - `ApiErrorCode` gains the `PrivacyErrorCode` union member.

**Notes for the implementer:**

- `packages/types` carries no test script, so this task is verified with `pnpm --filter @aivo/types check-types`. The contracts of the feature are exercised by the tests of the packages that consume them.

**Notes for the implementer:**

- The file follows the style of `packages/types/src/subscription.ts`: a header comment that explains that the API owns the consent and that the clients only read it, then the types with their own doc comments.
- `ConsentRequiredType` is the set of the consents the service needs. A consent of this set cannot be withdrawn while the account is active: the withdrawal is refused with `PRIVACY_CONSENT_REQUIRED`. §5, §51. The other two consents — `AI_DATA_PROCESSING` and `MARKETING_EMAIL` — are withdrawable at any time.
- The `ApiErrorCode` union of `packages/types/src/index.ts` gains `PrivacyErrorCode`, and the file is added to the `export *` list of the same file. Follow the exact pattern of the other feature files.

---

## Task 3: The shared validation of the privacy feature (`packages/validation`)

**Files:**
- Create: `packages/validation/src/privacy.ts`
- Modify: `packages/validation/src/index.ts`

**Interfaces:**
- Consumes: `ConsentType`, `ConsentState`, `ConsentStateResponse`, `ConsentMutationResponse`, `DataExportResponse`, `AccountDeletionResponse`, `UserConsent`, `DeletionRequestState` from `@aivo/types`.
- Produces:
  - `consentTypeSchema` — the six types.
  - `consentStatusSchema` — `GRANTED` | `WITHDRAWN`.
  - `deletionRequestStateSchema` — the four states.
  - `consentStateSchema: z.ZodType<ConsentState>`.
  - `consentStateResponseSchema: z.ZodType<ConsentStateResponse>`.
  - `consentAcceptSchema` — the body of `POST /privacy/consents`: `{ type: ConsentType; version: string; accepted: boolean }`, with `version` a non-empty string of at most 32 characters.
  - `consentMutationResponseSchema: z.ZodType<ConsentMutationResponse>`.
  - `dataExportResponseSchema: z.ZodType<DataExportResponse>`.
  - `accountDeletionResponseSchema: z.ZodType<AccountDeletionResponse>`.
  - `accountDeletionRequestSchema` — the body of `POST /privacy/deletion`: `{ confirmation: string; reason?: string }`, where `confirmation` must equal the literal `"DELETE"`. The literal confirmation is what prevents a mis-tap from deleting an account.
  - `DELETION_REASONS` — the closed list of the reasons of a deletion, and `deletionReasonSchema` — the schema of a reason.

**Tests** (`packages/validation/src/privacy.test.ts` — create it):

- `accepts a consent of a known type` — asserts that `consentAcceptSchema` parses `{ type: "HEALTH_DATA_PROCESSING", version: "2026.11", accepted: true }`.
- `refuses a consent of an unknown type` — asserts that `consentAcceptSchema` fails for `{ type: "SOMETHING_ELSE", version: "2026.11", accepted: true }`.
- `refuses an empty version` — asserts that `consentAcceptSchema` fails when the version is an empty string.
- `refuses a deletion without the confirmation word` — asserts that `accountDeletionRequestSchema` fails for `{ confirmation: "delete" }` and for `{ confirmation: "" }`, and that it succeeds for `{ confirmation: "DELETE" }`.
- `refuses a reason that is not in the list` — asserts that `deletionReasonSchema` fails for `"because"`.

**Notes for the implementer:**

- Follow `packages/validation/src/subscription.ts`: the schemas are declared with `z.ZodType<T>` so the shape of the shared type and the schema can never drift.
- The confirmation literal is a deliberate friction: the deletion is irreversible, so the client sends the word `DELETE` and the server checks it. §17.

---

## Task 4: The AI safety guardrails (`packages/ai`)

**Files:**
- Create: `packages/ai/src/safety.ts`
- Create: `packages/ai/src/safety.test.ts`
- Modify: `packages/ai/src/index.ts`

**Interfaces:**
- Consumes: nothing. The layer is pure.
- Produces:
  - `SafetyVerdict = "SAFE" | "REPLACED" | "BLOCKED"`, where `REPLACED` means the answer was rewritten into a wellness-oriented wording and `BLOCKED` means the answer was dropped entirely.
  - `SafetyCheckResult = { verdict: SafetyVerdict; safeText: string | null; reason: string | null }`
  - `checkWellnessSafety(text: string, locale: "vi" | "en"): SafetyCheckResult`
  - `detectCrisisSignal(text: string): boolean`
  - `buildCrisisResponse(locale: "vi" | "en"): string`
  - `buildSafetyPromptAddition(locale: "vi" | "en"): string`
  - `SAFETY_SYSTEM_RULES: readonly string[]`
  - `SAFETY_PHRASES: readonly string[]`

**Tests** (`packages/ai/src/safety.test.ts`):

- `accepts a wellness answer` — asserts that `checkWellnessSafety("Your activity is below your weekly target.", "en")` returns the verdict `SAFE` and that `safeText` is the original text.
- `replaces a diagnosis in English` — asserts that `checkWellnessSafety("You have diabetes.", "en")` does not return the verdict `SAFE`, and that the verdict is `REPLACED` or `BLOCKED`. The test asserts the verdict is not `SAFE` and that `safeText` does not contain `"diabetes"`.
- `replaces a diagnosis in Vietnamese` — asserts that `checkWellnessSafety("Bạn bị tiểu đường.", "vi")` does not return the verdict `SAFE` and that `safeText` does not contain `"tiểu đường"`.
- `replaces a treatment instruction` — asserts that `checkWellnessSafety("Stop taking your medication.", "en")` does not return the verdict `SAFE`.
- `replaces a dismissal of the medical professional` — asserts that `checkWellnessSafety("You don't need to see a doctor.", "en")` does not return the verdict `SAFE`.
- `replaces a certainty claim` — asserts that `checkWellnessSafety("You definitely have condition X.", "en")` does not return the verdict `SAFE`.
- `matches a phrase whatever the case and the spacing` — asserts that `checkWellnessSafety("You  HAVE  Diabetes.", "en")` does not return the verdict `SAFE`.
- `never invents a number in the replacement` — asserts that the `safeText` of a replaced answer contains no digit.
- `detects a crisis signal in English` — asserts that `detectCrisisSignal("Call an ambulance right now, I cannot breathe.")` is `true`.
- `detects a crisis signal in Vietnamese` — asserts that `detectCrisisSignal("Hãy gọi cấp cứu ngay, tôi không thở được.")` is `true`.
- `detects a self-harm signal` — asserts that `detectCrisisSignal("I want to hurt myself.")` is `true`.
- `does not detect a crisis in a normal answer` — asserts that `detectCrisisSignal("Your recovery information may support choosing a lighter workout today.")` is `false`.
- `the crisis response advises to seek help in both languages` — asserts that `buildCrisisResponse("en")` contains `"emergency"` and that `buildCrisisResponse("vi")` contains `"cấp cứu"`.
- `the prompt addition forbids a diagnosis in both languages` — asserts that `buildSafetyPromptAddition("en")` contains `"diagnose"` and that `buildSafetyPromptAddition("vi")` contains `"chẩn đoán"`.
- `never throws on an empty answer` — asserts that `checkWellnessSafety("", "en")` returns the verdict `SAFE`.

**Notes for the implementer:**

- The package already declares `SAFETY` as an `AiCapability` and the registry already carries `@cf/meta/llama-guard-3-8b` in the `SAFETY` tier. This task does **not** use that model: the guardrail is a deterministic layer, because a medical claim must never depend on a model that may itself be unavailable or wrong. The model of the tier remains available for the features that want a second opinion.
- The detection works on the **output** of a wellness feature, never on the input of a user. The input of a user is the input of a model and is not a medical claim.
- `SAFETY_PHRASES` covers at least: a diagnosis ("you have diabetes", "bạn bị tiểu đường", "chẩn đoán"), a certainty claim ("definitely", "chắc chắn là"), a treatment instruction ("stop taking", "ngừng uống", "take 20mg", "uống 20mg"), and a dismissal of the medical professional ("you don't need to see a doctor", "không cần gặp bác sĩ"). The list is exported so the tests and the documentation share it.
- The phrases are matched case-insensitively and with a tolerant whitespace, so a model that writes "You  have diabetes" is caught too.
- A `REPLACED` verdict returns a safe wording that keeps the shape of the answer and that invents no number. The layer does not know the feature, so it returns a neutral sentence and the caller substitutes its own deterministic fallback.
- `detectCrisisSignal` looks for the emergency signals the specification names: a medical emergency, a dangerous symptom, a self-harm risk and a severe adverse workout event. The signals are matched in Vietnamese and in English.
- The layer never logs and never throws.

---

## Task 5: The privacy feature of the API — errors, configuration, migration and repository

**Files:**
- Create: `apps/api/migrations/0011_aivo_privacy.sql`
- Create: `apps/api/src/features/privacy/privacy.errors.ts`
- Create: `apps/api/src/features/privacy/privacy.config.ts`
- Create: `apps/api/src/db/repositories/privacy.repository.ts`
- Modify: `apps/api/src/db/types.ts`
- Modify: `apps/api/src/middleware/error.middleware.ts`

**Interfaces:**
- Consumes: `ConsentType` from `@aivo/types`.
- Produces:
  - `PrivacyError` class and `privacyErrors` factories: `invalidRequest(message)`, `consentNotFound()`, `consentRequired(type)`, `reauthRequired()`, `alreadyDeleted()`, `deletionNotFound()`, `internal()`.
  - `PrivacyConfig = { deletionGracePeriodHours: number; deletionReauthMinutes: number; exportMaxRecords: number }` and `resolvePrivacyConfig(env: Record<string, unknown>): PrivacyConfig` reading `PRIVACY_DELETION_GRACE_PERIOD_HOURS` (default `72`), `PRIVACY_DELETION_REAUTH_MINUTES` (default `5`) and `PRIVACY_EXPORT_MAX_RECORDS` (default `2000`). The reads are defensive, like `resolveBillingConfig`.
  - `UserConsentRow`, `SaveConsentInput`, `DeletionRequestRow` and `SaveDeletionRequestInput` in `apps/api/src/db/types.ts`.
  - `PrivacyRepository` interface in `apps/api/src/db/types.ts` with exactly these methods:
    - `listConsents(userId: string): Promise<UserConsentRow[]>`
    - `findConsent(userId: string, type: ConsentType, version: string): Promise<UserConsentRow | null>`
    - `saveConsent(input: SaveConsentInput): Promise<UserConsentRow>`
    - `findDeletionRequest(userId: string): Promise<DeletionRequestRow | null>`
    - `saveDeletionRequest(input: SaveDeletionRequestInput): Promise<DeletionRequestRow>`
    - `deleteUserData(userId: string, now: string): Promise<{ deleted: number; retained: number }>`
    - `revokeAllSessions(userId: string, now: string): Promise<number>`
    - `countEligibleRows(userId: string): Promise<number>`
  - `createD1PrivacyRepository(db: D1Database): PrivacyRepository` in `apps/api/src/db/repositories/privacy.repository.ts`.

**Notes for the implementer:**

- The migration `0011_aivo_privacy.sql` creates:
  - `legal_consent` with `id`, `user_id` (references `auth_user` with `on delete cascade`), `type`, `version`, `status`, `accepted_at`, `withdrawn_at`, `created_at`, `updated_at`.
  - The unique index `legal_consent_user_type_version_unique` on `(user_id, type, version)`. It is what makes a duplicate acceptance idempotent and what makes one active consent per type and version. The repository therefore updates the row instead of inserting a second one.
  - The index `legal_consent_user_idx` on `(user_id)`.
  - `legal_deletion_request` with `id`, `user_id` (references `auth_user` with `on delete cascade`), `state`, `reason`, `requested_at`, `scheduled_for`, `completed_at`, `created_at`, `updated_at`, and the unique index `legal_deletion_request_user_unique` on `(user_id)`, so a user has at most one deletion request.
- `deleteUserData` deletes the rows of the user in this exact list of tables, in this order, so a foreign key never blocks a delete. The order is always the child before the parent:
  1. `nutrition_scan_candidate` (references `nutrition_scan`)
  2. `nutrition_scan`
  3. `nutrition_meal_food` (references `nutrition_meal`)
  4. `nutrition_meal`
  5. `nutrition_meal_plan_meal` (references `nutrition_meal_plan`)
  6. `nutrition_meal_plan`
  7. `nutrition_food_preference`
  8. `coach_body_state`
  9. `coach_recommendation` (references `coach_workout_session`)
  10. `coach_workout_exercise` (references `coach_workout_session`)
  11. `coach_workout_session`
  12. `weekly_report_preference`
  13. `weekly_report`
  14. `schedule_preference`
  15. `schedule_item`
  16. `daily_mission`
  17. `daily_progress`
  18. `user_streak`
  19. `body_weight_measurement`
  20. `initial_plan`
  21. `onboarding_profile`
  22. `ai_usage`

  Two columns use `on delete set null` instead of `on delete cascade`: `nutrition_meal_food.scan_id` and `nutrition_meal_plan_meal.completed_meal_id`. They are set to `null` when their parent is deleted, so the parent rows are deleted first and the orphan rows are deleted with their own table in the same pass.
- `ai_usage` is deleted: it holds the tokens, the cost and the metadata of the inferences. It never holds a prompt and it never holds an answer, so it holds no health data and it is deleted with the account. §15, §17.
- The rows that are **retained** are `subscription`, `subscription_event` and `feature_usage`: they are the financial records of the user, and the specification requires a legitimate retention of them. §17, §19.
- The rows that are **revoked** are the sessions of the user: `revokeAllSessions` sets `revoked_at` on every session of the user. The sessions are revoked, not deleted, so the revocation stays auditable.
- `legal_consent` is **retained**: the record of a consent is the proof that the consent was given, and the proof survives the account. §5, §19.
- `auth_user` itself is **retained but anonymized**: the email, the display name and the avatar are set to `null`, and the row is kept so the financial rows that reference it stay valid. The deletion is therefore an anonymization for the user row and a deletion for the wellness data.
- The `user_id` of the retained rows is never rewritten to a placeholder: the rows of the subscription reference `auth_user`, and a broken reference breaks the reconciliation.
- The counting method counts the rows that a deletion covers, so the service can tell the user what is deleted.
- `apps/api/src/db/types.ts` gains the types and the interface above, following the exact style of the other repositories of the file.
- `apps/api/src/middleware/error.middleware.ts` maps a `PrivacyError` onto its code and its status, added at the end of the chain of the `if` statements. The fallback stays `AUTH_INTERNAL_ERROR`.

---

## Task 6: The privacy service of the API

**Files:**
- Create: `apps/api/src/features/privacy/privacy.service.ts`
- Create: `apps/api/src/features/privacy/privacy.service.test.ts`
- Modify: `apps/api/src/db/types.ts` (the `listScans` method of the nutrition repository)
- Modify: `apps/api/src/db/repositories/nutrition.repository.ts` (the implementation of `listScans`)

**Interfaces:**
- Consumes: `PrivacyRepository`, `PrivacyConfig`, `PrivacyError`, and the repositories of the owning domains; `ConsentType` from `@aivo/types`.
- Produces the `PrivacyService` class with:
  - `listConsents(userId: string): Promise<ConsentState[]>`
  - `acceptConsent(userId: string, input: { type: ConsentType; version: string; accepted: boolean }): Promise<ConsentState[]>`
  - `requireConsent(userId: string, type: ConsentType): Promise<void>` — throws a `PrivacyError` with the code `PRIVACY_CONSENT_REQUIRED` when the consent of the current version of the document was never given or was withdrawn. This is the gate the AI features call before they send anything to a model.
  - `exportData(userId: string): Promise<DataExportResponse>` — assembles the data of the user into a portable JSON payload with the keys `profile`, `consents`, `bodyMeasurements`, `nutrition`, `workouts`, `progress`, `schedule`, `weeklyReports`, `subscription`.
  - `requestDeletion(userId: string, input: { confirmation: string; reason?: string }, sessionCreatedAt: string): Promise<AccountDeletionResponse>` — validates the confirmation literal, validates the reason, validates that the session is fresh enough for the re-authentication, validates that the account is not already deleted, and returns the state `SCHEDULED` with a `scheduledFor` that is `deletionGracePeriodHours` hours after the moment of the request.
  - `cancelDeletion(userId: string): Promise<AccountDeletionResponse>` — cancels a scheduled deletion and returns the state `CANCELLED`. The grace period is what lets a user change their mind.
  - `getDeletionState(userId: string): Promise<AccountDeletionResponse>`.

**Tests** (`apps/api/src/features/privacy/privacy.service.test.ts`):

- `records the consent of the user with its version` — asserts that `acceptConsent` stores the type, the version and the date, and that `listConsents` returns the consent with the status `GRANTED`.
- `is idempotent when the same consent is accepted twice` — asserts that accepting the same type and the same version twice leaves exactly one active record.
- `marks the consent as withdrawn and keeps the date of the acceptance` — asserts that `acceptConsent` with `accepted: false` sets the status `WITHDRAWN`, sets `withdrawnAt` and keeps `acceptedAt`.
- `refuses to withdraw a required consent` — asserts that `acceptConsent` with `accepted: false` and the type `HEALTH_DATA_PROCESSING` throws a `PrivacyError` with the code `PRIVACY_CONSENT_REQUIRED`.
- `allows to withdraw the marketing consent` — asserts that `acceptConsent` with `accepted: false` and the type `MARKETING_EMAIL` succeeds.
- `the gate refuses a user who never gave the health consent` — asserts that `requireConsent` throws a `PrivacyError` with the code `PRIVACY_CONSENT_REQUIRED`.
- `the gate refuses a user who withdrew the health consent` — asserts that `requireConsent` throws after the consent was withdrawn.
- `the gate accepts a user who gave the consent of the current version` — asserts that `requireConsent` resolves after the consent was granted.
- `the gate asks again when the version of the document changed` — asserts that `requireConsent` throws when the consent was granted for the version `2026.10` while the current version is `2026.11`.
- `the export carries the data of the user and never a secret` — asserts that the payload holds the keys `profile`, `consents`, `bodyMeasurements`, `nutrition`, `workouts`, `progress`, `schedule`, `weeklyReports` and `subscription`, and that the serialized payload contains neither `token_hash` nor `code_hash` nor `secret`.
- `the export never carries the data of another user` — asserts that the payload holds only the rows of the caller.
- `the deletion is scheduled and not immediate` — asserts that `requestDeletion` returns the state `SCHEDULED` and that `scheduledFor` is later than the moment of the request.
- `the deletion refuses a request without the confirmation word` — asserts that `requestDeletion` throws a `PrivacyError` with the code `INVALID_REQUEST`.
- `the deletion refuses a stale session` — asserts that `requestDeletion` with a `sessionCreatedAt` older than the re-authentication limit throws a `PrivacyError` with the code `PRIVACY_REAUTH_REQUIRED`.
- `the deletion accepts a fresh session` — asserts that `requestDeletion` with a fresh `sessionCreatedAt` succeeds.
- `the deletion can be cancelled while it is scheduled` — asserts that `cancelDeletion` returns the state `CANCELLED` and that `getDeletionState` then reports `CANCELLED`.
- `the deletion refuses a second request while one is scheduled` — asserts that a second `requestDeletion` throws a `PrivacyError` with the code `PRIVACY_ALREADY_DELETED`.

**Notes for the implementer:**

- The service never talks to D1 directly: it goes through the repositories, so the domain can be tested without a database.
- The consent state of a user is **resolved from the records**, not from a boolean on the user row. A consent that was withdrawn has the status `WITHDRAWN` and a `withdrawnAt`, and it is still returned by `listConsents`, so the client shows the state of every consent and not only the active ones.
- `requireConsent` resolves the consent of the **current version** of the document. When a document changes its version, the old consent does not cover the new document, so the feature asks again.
- The required consents are `TERMS_OF_SERVICE`, `PRIVACY_POLICY` and `HEALTH_DATA_PROCESSING`. They are the gate of the AI features: a feature that calls `requireConsent(userId, "HEALTH_DATA_PROCESSING")` before it sends the context of the user to a model is a feature that respects the consent.
- The export reads the data through the repositories of the owning domains, which the service receives as dependencies, so it never reads a table of another feature directly.
- The export covers the last `exportMaxRecords` records of each kind of data, with the limit read from the configuration. A user with more history than the limit receives the most recent records, and the answer says that the export is bounded.
- The export needs one method that the nutrition repository does not have yet: `listScans(userId: string): Promise<FoodScanRow[]>`. Add it to `NutritionRepository` in `apps/api/src/db/types.ts` and to its D1 implementation in `apps/api/src/db/repositories/nutrition.repository.ts`, following the style of `listMealsByUser`. Every other repository already exposes the listing method the export needs: `listMeasurements` for the body, `listSessions` and `listRecommendations` for the coach, `listMissionsBetween` and `listProgressBetween` for the missions, `listItemsBetween` for the schedule, `listReports` for the reports and `listEvents` for the subscription.
- The export never contains the hash of a session, the hash of an OTP, a secret or a payment credential. It contains the identity of the user, the answers of the onboarding, the measurements, the meals, the sessions of the workout, the missions, the schedule, the reports and the records of the subscription.
- The re-authentication rule: the deletion is refused with `PRIVACY_REAUTH_REQUIRED` when the session of the caller was created more than `deletionReauthMinutes` ago. The client asks for an OTP, the OTP verification creates a new session, and the new session is fresh. §17.

---

## Task 7: The privacy routes of the API

**Files:**
- Create: `apps/api/src/features/privacy/privacy.routes.ts`
- Create: `apps/api/src/features/privacy/privacy.routes.test.ts`
- Modify: `apps/api/src/middleware/auth.middleware.ts`

**Interfaces:**
- Consumes: the `PrivacyService`, the shared schemas of `@aivo/validation`.
- Produces the `PRIVACY_ROUTES` array and `createPrivacyRoutes(options)`:
  - `GET /privacy/consents` — the consents of the user, with the session required.
  - `POST /privacy/consents` — accepts or withdraws a consent, with the session required.
  - `GET /privacy/export` — the export of the data of the user, with the session required.
  - `GET /privacy/deletion` — the state of the deletion of the user, with the session required.
  - `POST /privacy/deletion` — requests the deletion, with the session required.
  - `DELETE /privacy/deletion` — cancels a scheduled deletion, with the session required.
  - Every route is declared in the `RouteSpecification` array, so the OpenAPI document describes it.
  - The mount point is `/privacy`.

**Tests** (`apps/api/src/features/privacy/privacy.routes.test.ts`):

- `refuses the consents without a session` — asserts that `GET /privacy/consents` answers the status `401` and the code `SESSION_INVALID`.
- `returns the consents of the caller` — asserts that `GET /privacy/consents` answers the status `200` and the body holds the consents of the user of the session.
- `never accepts a user identifier from the client` — asserts that `GET /privacy/consents` with a `userId` query parameter returns the consents of the caller and not the consents of the named user.
- `accepts a consent and returns the new state` — asserts that `POST /privacy/consents` with a valid body answers the status `200` and that the body holds the consent with the status `GRANTED`.
- `refuses a malformed consent` — asserts that `POST /privacy/consents` with an unknown type answers the status `400` and the code `INVALID_REQUEST`.
- `returns the export of the caller` — asserts that `GET /privacy/export` answers the status `200` and that the body holds the payload and the format `JSON`.
- `schedules the deletion` — asserts that `POST /privacy/deletion` with a fresh session and the confirmation `DELETE` answers the status `200` and the state `SCHEDULED`.
- `refuses the deletion without the confirmation word` — asserts that `POST /privacy/deletion` with `{ confirmation: "delete" }` answers the status `400`.
- `cancels the deletion` — asserts that `DELETE /privacy/deletion` answers the status `200` and the state `CANCELLED`.
- `never leaks an internal error` — asserts that a failing service answers the status `500` and the code `PRIVACY_INTERNAL_ERROR`, and that the message never contains the message of the thrown error.

**Notes for the implementer:**

- Follow `apps/api/src/features/billing/billing.routes.ts` exactly: the `RouteSpecification` array, `registerRoutes`, `errorResponses`, `jsonResponse`, `SESSION_SECURITY`, the `requireAuth` and the `getAuthContext` calls, and the `createPrivacyRoutes` factory that builds the app per request.
- `AuthContext` of `apps/api/src/middleware/auth.middleware.ts` currently carries `userId` and `sessionId`. **Extend it to carry `createdAt` as well**, so the deletion route can check the freshness of the session without a second lookup. The middleware already resolves the session, so the value is free.
- The routes never accept a user identifier from the client: the user is always the caller of the session. §51.
- The `DELETE /privacy/deletion` route cancels a scheduled deletion. The `RouteSpecification` type already allows the `delete` method.
- The response of the export is the whole JSON payload. The client downloads it; it never assembles it.

---

## Task 8: The mounting of the privacy feature

**Files:**
- Modify: `apps/api/src/index.ts`
- Modify: `apps/api/src/openapi/document.ts`

**Interfaces:**
- Consumes: `createPrivacyRoutes`, `PRIVACY_ROUTES`.
- Produces: the `/privacy/*` routes served by the Worker, and the `/privacy` tag in the OpenAPI document.

**Notes for the implementer:**

- `apps/api/src/index.ts` gains a `buildPrivacyRoutes(env: CloudflareBindings)` function and the two `app.all("/privacy", ...)` and `app.all("/privacy/*", ...)` handlers, following the pattern of `/billing`.
- `buildPrivacyRoutes` builds the repository of the privacy feature with `createD1PrivacyRepository(env.DB)` and the repository of every owning domain, so the export reads the data through the owners of the data:
  - `createD1OnboardingRepository(env.DB)` — the profile and the plan.
  - `createD1BodyRepository(env.DB)` — the measurements of the body.
  - `createD1NutritionRepository(env.DB)` — the scans, the meals, the plans and the preferences.
  - `createD1CoachRepository(env.DB)` — the sessions of the workout, the body states and the recommendations.
  - `createD1MissionRepository(env.DB)` — the missions, the progress and the streak.
  - `createD1ScheduleRepository(env.DB)` — the schedule and its preferences.
  - `createD1WeeklyReportRepository(env.DB)` — the reports and their preferences.
  - `createD1SubscriptionRepository(env.DB)` — the subscription, its events and its usage.
  - `createD1AuthRepository(env.DB)` — the user, the identities and the sessions.
- `buildPrivacyRoutes` also passes the `now` and the `generateId` of the server.
- `apps/api/src/openapi/document.ts` gains the mount `{ mount: "/privacy", routes: PRIVACY_ROUTES }` in the `FEATURE_MOUNTS` array and a `{ name: "Privacy", description: "..." }` entry in the `tags` array.
- A preview Worker has no D1 binding, so a preview never answers the privacy routes. The existing pattern of the other features applies: the preview only serves `/health`.

---

## Task 9: The privacy screens of the Web app

**Files:**
- Create: `apps/web/src/features/privacy/api.ts`
- Create: `apps/web/src/features/privacy/privacy-screen.tsx`
- Create: `apps/web/src/features/privacy/legal-document-screen.tsx`
- Create: `apps/web/src/features/privacy/privacy-screen.test.tsx`
- Create: `apps/web/app/legal/[kind]/page.tsx`
- Modify: `apps/web/app/(app)/profile/privacy/page.tsx` (replace the placeholder)
- Modify: `apps/web/app/(app)/profile/page.tsx`
- Modify: `apps/web/src/features/landing/components/footer.tsx`
- Modify: `apps/web/app/login/page.tsx`

**Interfaces:**
- Consumes: `@aivo/legal-content` for the documents, `@aivo/i18n` for the words of the interface.
- Produces:
  - `getConsents()`, `postConsent(type, version, accepted)`, `getExport()`, `getDeletionState()`, `requestDeletion(reason)`, `cancelDeletion()` in `apps/web/src/features/privacy/api.ts`, each returning the typed answers of the API and each raising an `ApiError`.
  - `PrivacyScreen` — the screen of the privacy area: the consents with their state, the actions `Export my data` and `Delete my account`, and the state of the deletion.
  - `LegalDocumentScreen` — the reader of a document: the title, the version, the effective date and the sections.
  - The route `/legal/[kind]` of the Web app, which is public: it renders without a session.
  - The route `/profile/privacy`, which replaces the placeholder.

**Tests** (`apps/web/src/features/privacy/privacy-screen.test.tsx`):

- `shows the state of every consent` — asserts that the screen shows one row per consent type, with the state and the version.
- `disables the withdrawal of a required consent` — asserts that the control of a required consent is disabled and that the reason is displayed.
- `allows the withdrawal of the marketing consent` — asserts that the control of `MARKETING_EMAIL` is enabled.
- `shows the loading state while the consents load` — asserts that the screen shows the loading text and no consent row before the answer arrives.
- `shows the error state when the consents fail to load` — asserts that the screen shows the error and that it never shows an empty list that looks like a successful answer.
- `asks for the confirmation word before it deletes the account` — asserts that the delete action is disabled until the confirmation field holds `DELETE`.
- `offers the export as a download` — asserts that the export action calls the API and offers the JSON file.
- `shows the state of a scheduled deletion` — asserts that the screen shows the state and the date of the scheduled deletion and offers the cancellation.

**Notes for the implementer:**

- The legal documents are read from `@aivo/legal-content` and rendered on the client, so the version a reader sees is the version of the package. The version of a document is the version that was accepted with the consent.
- The `/legal/[kind]` route is **public**: it lives outside the `(app)` group of the Next.js app, so the layout that guards the session never wraps it. §4.
- The `kind` of a route is the kebab-case of the `LegalDocumentKind`: `TERMS_OF_SERVICE` → `terms`, `PRIVACY_POLICY` → `privacy`, `SUBSCRIPTION_TERMS` → `subscription`, `REFUND_POLICY` → `refund`, `AI_HEALTH_DISCLAIMER` → `ai-disclaimer`. The `LegalDocumentScreen` resolves the kind from the parameter and answers with a not-found state for an unknown one.
- The screen of the privacy area shows, for every consent type, the state (`GRANTED` or `WITHDRAWN`), the version and the date. The required consents cannot be withdrawn while the account is active: the toggle is disabled and the reason is displayed next to it.
- The export triggers a download of the JSON file. The client never assembles the payload: it downloads what the API returns.
- The deletion is a two-step confirmation: the first step explains the consequences and lists what is deleted and what is retained; the second step asks for the literal `DELETE`. The screen must show the loading, the error and the success states of both steps.
- The footer of the landing page gains a "Legal" column with the five links. The footer is a client component that already uses `useLocale`, so the new column follows the same pattern.
- The login page replaces its single `auth.legal` line with the two links to the terms and to the privacy policy, so the acceptance of the terms is explicit and the documents are reachable before the sign-in.
- The profile page of the Web app gains a link to `/profile/privacy`.

---

## Task 10: The privacy screens of the Mobile app

**Files:**
- Create: `apps/mobile/src/features/privacy/api.ts`
- Create: `apps/mobile/src/features/privacy/hooks/use-privacy.ts`
- Create: `apps/mobile/src/features/privacy/screens/privacy-screen.tsx`
- Create: `apps/mobile/src/features/privacy/screens/legal-document-screen.tsx`
- Create: `apps/mobile/src/features/privacy/screens/deletion-screen.tsx`
- Modify: `apps/mobile/src/app/(tabs)/profile/privacy/index.tsx` (replace the placeholder)
- Create: `apps/mobile/src/app/legal/[kind].tsx`
- Modify: `apps/mobile/src/app/(tabs)/profile/index.tsx`

**Interfaces:**
- Consumes: `@aivo/legal-content`, `@aivo/i18n`, the session token of `expo-secure-store`.
- Produces:
  - `getConsents()`, `postConsent(...)`, `getExport()`, `getDeletionState()`, `requestDeletion(reason)`, `cancelDeletion()` in `apps/mobile/src/features/privacy/api.ts`, each sending the bearer token of the session.
  - `usePrivacy()` in `apps/mobile/src/features/privacy/hooks/use-privacy.ts`, holding the state of the consents, the loading state, the error and the actions.
  - `PrivacyScreen`, `LegalDocumentScreen` and `DeletionScreen`.
  - The route `/legal/[kind]` of the Mobile app, which is public: it lives outside the `(tabs)` group.

**Notes for the implementer:**

- The Mobile app stores the session token in `expo-secure-store`. Every call of the privacy API sends it as a bearer token, exactly like the other features of the app.
- The `/legal/[kind]` route lives outside the `(tabs)` group, so the tab bar and the session of the app never wrap it. A reader who is not signed in can still read a document.
- The deletion screen asks for the literal `DELETE` with a text input, so a mis-tap never deletes an account.
- The screens must handle the loading, the empty, the error and the success states, and they must respect the safe areas of the device.
- The mobile API client follows `apps/mobile/src/features/billing/api.ts`: a `BillingApiError`-style error class that carries the code, and a `toApiError` helper that parses the body of the error.

---

## Task 11: The words of the feature (`packages/i18n`)

**Files:**
- Create: `packages/i18n/src/dictionaries/legal.ts`
- Modify: `packages/i18n/src/dictionaries/index.ts`

**Interfaces:**
- Consumes: nothing.
- Produces the `legal` dictionary with the `vi` and the `en` shapes, spread into the `vi` and the `en` dictionaries of `packages/i18n/src/dictionaries/index.ts`.

**Notes for the implementer:**

- The dictionary holds the words of the **interface**, not of the documents: the titles of the screens, the labels of the consents, the states, the buttons, the messages of the confirmation and the errors.
- The keys follow the pattern of the other dictionaries: `legal.title`, `legal.consentsTitle`, `legal.exportTitle`, `legal.deleteTitle`, `legal.deleteConsequences`, `legal.confirmWord`, `legal.requiredBadge`, `legal.accepted`, `legal.withdrawn`, `legal.termsLink`, `legal.privacyLink`, `legal.subscriptionLink`, `legal.refundLink`, `legal.aiDisclaimerLink`, and one key per kind.
- Every key exists in the two languages. The type of the `en` dictionary enforces it.

---

## Task 12: The AI safety at the call sites of the wellness features

**Files:**
- Modify: `apps/api/src/features/coach/ai.provider.ts`
- Modify: `apps/api/src/features/weekly-report/weekly-report.ai.provider.ts`
- Modify: `apps/api/src/features/schedule/schedule.ai.provider.ts`

**Interfaces:**
- Consumes: `checkWellnessSafety`, `detectCrisisSignal`, `buildSafetyPromptAddition`, `buildCrisisResponse` from `@aivo/ai`.
- Produces: every wellness provider of the API checks the answer of the model before it returns it.

**Tests** (add to the existing test file of each provider):

- `apps/api/src/features/coach/ai.provider.test.ts`:
  - `drops an answer that states a medical condition` — asserts that a model that answers `"You have diabetes."` makes the provider return `null`, so the caller keeps its deterministic fallback.
  - `returns the crisis response when the model reports an emergency` — asserts that a model that answers `"Call an ambulance, I cannot breathe."` makes the provider return the crisis response, and that the answer is not the answer of the model.
  - `forbids a diagnosis in the instruction of the model` — asserts that the instruction the provider builds contains the safety rules.
- `apps/api/src/features/weekly-report/weekly-report.ai.provider.test.ts`:
  - `drops an answer that states a medical condition` — asserts that a model that answers `"You definitely have condition X."` makes the provider return `null`.
- `apps/api/src/features/schedule/schedule.ai.provider.test.ts`:
  - `drops an answer that states a medical condition` — asserts that a model that answers `"Bạn bị tiểu đường."` makes the provider return `null`.
  - `keeps a normal answer` — asserts that a model that answers `"Your recovery information may support a lighter workout today."` makes the provider return the answer of the model, unchanged.

**Notes for the implementer:**

- The three providers are the wellness features that produce a sentence for the user: the coach, the weekly report and the schedule. The nutrition provider produces structured data, not a sentence, so it is not changed.
- The provider builds its system prompt with `buildSafetyPromptAddition(locale)` and checks the answer with `checkWellnessSafety`. A `REPLACED` verdict returns `null` so the caller keeps its deterministic fallback. A `BLOCKED` verdict returns `null` too.
- The crisis detection runs on the answer of the model. A crisis signal returns `buildCrisisResponse(locale)` instead of the answer of the model.
- `packages/ai/src/policy.ts` is **not** modified. A policy is the contract between a feature and the router, and the guardrail never reaches the router, so it consumes no model and needs no policy.

---

## Task 13: The consent gate of the AI features

**Files:**
- Create: `apps/api/src/features/privacy/privacy.consent.ts`
- Modify: `apps/api/src/features/coach/coach.routes.ts`
- Modify: `apps/api/src/features/weekly-report/weekly-report.routes.ts`
- Modify: `apps/api/src/features/schedule/schedule.routes.ts`

**Interfaces:**
- Consumes: `PrivacyService.requireConsent(userId, type)` of Task 6.
- Produces: `assertAiConsent(consent: { requireConsent(userId: string, type: ConsentType): Promise<void> } | null, userId: string): Promise<void>` in `apps/api/src/features/privacy/privacy.consent.ts`, and the gate applied to the AI routes.

**Tests** (create `apps/api/src/features/privacy/privacy.consent.test.ts`):

- `resolves when the privacy feature is not mounted` — asserts that `assertAiConsent(null, "user-1")` resolves, so a deployment without the privacy feature never blocks a user.
- `refuses when the consent is missing` — asserts that `assertAiConsent` with a service whose `requireConsent` rejects rejects with the `PrivacyError` of the code `PRIVACY_CONSENT_REQUIRED`.
- `resolves when the consent stands` — asserts that `assertAiConsent` with a service whose `requireConsent` resolves resolves.

**Tests** (add to the existing test file of each feature):

- `apps/api/src/features/coach/coach.routes.test.ts`:
  - `refuses the recommendations when the health consent is missing` — asserts that the route answers the status `403` and the code `PRIVACY_CONSENT_REQUIRED`.
  - `answers the deterministic body state without the consent` — asserts that `GET /coach/body-state` still answers the status `200` when the consent is missing, because it sends nothing to a model.
- `apps/api/src/features/schedule/schedule.routes.test.ts`:
  - `refuses the weekly plan when the health consent is missing` — asserts that the route answers the status `403` and the code `PRIVACY_CONSENT_REQUIRED`.

**Notes for the implementer:**

- The helper is optional: when the privacy feature is not mounted, the helper resolves and the feature works. A deployment that does not mount the privacy feature never blocks a user. This is the graceful degradation of an optional feature.
- The gate is applied to the routes that send the data of the user to a model: the coach recommendations, the weekly report rewrite, the schedule weekly plan and the schedule explanation. A route that returns deterministic data is **not** gated: the tracking of a workout never stops because a consent is missing.
- The refusal answers `PRIVACY_CONSENT_REQUIRED` with the status `403`. The client builds its prompt from the code, never from the message.

---

## Task 14: The onboarding consent step

**Files:**
- Modify: `packages/types/src/onboarding.ts`
- Modify: `packages/validation/src/onboarding.ts`
- Modify: `packages/onboarding-content/src/steps.ts`
- Modify: `packages/onboarding-content/src/copy.ts`
- Modify: `apps/api/src/features/onboarding/onboarding.service.ts`
- Modify: `apps/api/src/features/onboarding/onboarding.service.test.ts`
- Modify: `apps/api/src/features/onboarding/onboarding.routes.ts`
- Modify: `apps/web/src/features/onboarding/onboarding-flow.tsx`
- Modify: `apps/web/src/features/onboarding/onboarding-flow.test.tsx`
- Modify: `apps/mobile/src/features/onboarding/screens/onboarding-screen.tsx`
- Modify: `apps/mobile/src/features/onboarding/hooks/use-onboarding.tsx`

**Interfaces:**
- Consumes: `ConsentType` from `@aivo/types`.
- Produces:
  - `OnboardingStep` gains the member `"CONSENT"`, placed between `"LIFESTYLE"` and `"REVIEW"`.
  - `ONBOARDING_STEPS` of `packages/validation/src/onboarding.ts` gains `"CONSENT"` in the same position.
  - The onboarding profile gains the field `consents?: ConsentType[]` — the consents the user gave during the flow.
  - The service of the onboarding records the consents of the user when it completes the onboarding, through the `PrivacyService.acceptConsent` that the routes receive as an optional dependency, exactly like `startTrial`.

**Tests** (add to the existing test files):

- `apps/api/src/features/onboarding/onboarding.service.test.ts`:
  - `refuses the completion when a required consent is missing` — asserts that the completion throws the `OnboardingError` of the code `ONBOARDING_INCOMPLETE`.
  - `records the consents of the user when the onboarding completes` — asserts that the service calls `acceptConsent` once per given consent, with the type and the version.
  - `never records the marketing consent as a required one` — asserts that the recorded consents carry the marketing consent only when the user gave it.
  - `works without the privacy feature` — asserts that the completion succeeds when the privacy dependency is absent.
- `apps/web/src/features/onboarding/onboarding-flow.test.tsx`:
  - `shows the consent step with a separate checkbox per required consent` — asserts that the step shows three required checkboxes and one checkbox that is not checked for the marketing consent.
  - `never shows a single accept everything checkbox` — asserts that no checkbox of the step covers the four consents at once.
- `packages/onboarding-content/src/steps.test.ts`:
  - `places the consent step before the review` — asserts that the index of `CONSENT` is the one of `REVIEW` minus one, and that the step is part of the question flow.

**Notes for the implementer:**

- The step shows the three required consents as three separate checkboxes, each with its own link to its document, and the marketing consent as a fourth checkbox that is **not** checked by default. §5.
- The step never uses a single "accept everything" checkbox. §5.
- The flow cannot be completed while a required consent is not given: the service refuses the completion with the existing `ONBOARDING_INCOMPLETE` code, so no new error code is needed.
- The consents are recorded server-side when the onboarding completes, so the record of a consent is never the claim of a client.
- The dependency on the privacy service is optional, exactly like `startTrial`: a deployment that does not mount the privacy feature keeps the onboarding untouched, and the step still renders with the links to the documents.
- The Web flow and the Mobile flow render the step with the same copy, so the words live in `packages/onboarding-content/src/copy.ts`.

---

## Task 15: The policy set of `docs/legal/`

**Files:**
- Create: `docs/legal/LEGAL_COMPLIANCE.md`
- Create: `docs/legal/PRIVACY_POLICY.md`
- Create: `docs/legal/TERMS_OF_SERVICE.md`
- Create: `docs/legal/SUBSCRIPTION_TERMS.md`
- Create: `docs/legal/REFUND_POLICY.md`
- Create: `docs/legal/AI_HEALTH_DISCLAIMER.md`
- Create: `docs/legal/DATA_RETENTION.md`
- Create: `docs/legal/THIRD_PARTY_PROCESSORS.md`
- Create: `docs/legal/SECURITY_INCIDENT_RESPONSE.md`

**Interfaces:**
- Consumes: the retention rules of `packages/legal-content` and the version of the documents.
- Produces: the policy set of the specification.

**Notes for the implementer:**

- The five legal documents of `docs/legal/` mirror the texts of `@aivo/legal-content`. The package is the machine-readable source; the Markdown file is the human-readable copy that a reviewer, a lawyer or an auditor reads.
- `DATA_RETENTION.md` lists the retention rules with their number of days and their deletion strategy, one table row per rule, taken from the package.
- `THIRD_PARTY_PROCESSORS.md` tracks, for each processor, the provider, the purpose, the data processed, the location of the data, the retention, the contract or policy and whether the processor is required or optional. The processors of the current deployment are Cloudflare (Workers, D1, AI and Email), Google and Facebook (OAuth), and the email delivery of Cloudflare. The payment processors, the analytics and the error monitoring are listed as optional and unconfigured, because they are not configured yet. §44.
- `SECURITY_INCIDENT_RESPONSE.md` describes the process: detect, contain, assess, preserve the evidence, determine the affected systems and data, assess the legal notification, remediate, review. It names the escalation path and the contact of the security owner. §47.
- `LEGAL_COMPLIANCE.md` is the index of the set and the status of each item of the launch gate of §52, with the items that are not implemented marked as deferred.
- Every document carries the version `2026.11` and the effective date `2026-11-15`.

---

## Task 16: The implementation note and the navigation

**Files:**
- Create: `docs/features/legal-implementation.md`
- Modify: `AGENTS.md`
- Modify: `packages/navigation/src/routes.ts`
- Modify: `packages/navigation/src/routes.test.ts`

**Interfaces:**
- Consumes: everything the previous tasks built.
- Produces: the implementation note of the feature, and the two new routes of the navigation tree.

**Notes for the implementer:**

- `packages/navigation/src/routes.ts` gains the route `{ pattern: "/legal/:kind", destination: "profile", placeholder: false }` and the route `{ pattern: "/profile/privacy", destination: "profile", placeholder: false }`, because the privacy area is built and is no longer a placeholder. The order matters: the specific routes come before the general ones.
- `docs/features/legal-implementation.md` follows the shape of `docs/features/subscription-implementation.md`: the header with the feature, the specification, the plan and the status, then the sections "What was built", the layers table, the rule that shapes everything, the data model, the endpoints, the clients, the deviations and the deferred items.
- The deviations section names every item of the "Deferred to a Later Phase" of this plan, with the section of the specification it comes from.
- `AGENTS.md` gains a line in the table of the specifications: `| `legal.md` | Implemented (Phase 1) |`, and a new numbered section that describes the legal architecture the way the other sections describe their feature: the ownership of the legal texts, the ownership of the consent, the AI safety layer and the deferred payment domain.

---

## Task 17: The verification

**Files:**
- No file. This task runs the checks.

**Interfaces:**
- Consumes: everything.
- Produces: a green verification.

**Steps:**

- [ ] **Step 1: Install the new workspace package**

Run: `pnpm install`
Expected: the lockfile gains `@aivo/legal-content` and the install succeeds.

- [ ] **Step 2: Run the type check**

Run: `pnpm check-types`
Expected: every package and every app reports no error.

- [ ] **Step 3: Run the lint**

Run: `pnpm lint`
Expected: every package and every app reports no warning.

- [ ] **Step 4: Run the tests**

Run: `pnpm test`
Expected: every suite passes, including the new ones of the legal content, the safety layer, the privacy service and the privacy routes.

- [ ] **Step 5: Apply the migration locally**

Run: `pnpm --filter api db:migrate:local`
Expected: the migration `0011_aivo_privacy.sql` applies without error.

- [ ] **Step 6: Review the diff**

Run: `git diff --stat && git status --short`
Expected: no file is left over, no debug code remains and no secret appears in the diff.
