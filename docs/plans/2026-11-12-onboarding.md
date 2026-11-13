# Onboarding Feature Implementation Plan

**Goal:** 实现 `docs/features/onboarding.md` 规定的 onboarding 流程：认证后收集目标/身体/活动/训练/营养/作息信息，服务端持久化草稿并生成初始计划，Web 与 Mobile 客户端分别提供移动优先的交互界面。

**Architecture:** `apps/api` 是唯一权威（route → auth middleware → validation → OnboardingService → ProfileRepository / PlanRepository）。共享契约放在 `packages/types`（枚举与 DTO）、`packages/validation`（zod schema）、新增 `packages/units`（公制/英制换算，Web 与 Mobile 共用，避免两端重复实现）、新增 `packages/onboarding-content`（步骤顺序、选项文案、Review 摘要，Web 与 Mobile 共用同一份问题与文案）。计划生成是确定性的领域计算（`PlanService`，Mifflin-St Jeor + 活动系数 + 目标修正），不引入任何外部 AI 调用；缺少必要生理输入时**不产出**热量目标，只产出训练与活动目标。

**Tech Stack:** Hono 4 + Cloudflare Workers + D1 + Zod 4 + Vitest + Next.js (vinext) + Expo Router + Playwright

**Spec:** `docs/features/onboarding.md`

---

## Global Constraints

- 服务端是 onboarding 状态与完成状态的唯一权威；客户端不得用本地存储推断是否已完成 onboarding。
- 支持的认证方式不变（Google / Facebook / Email OTP）。
- 错误响应统一 `{ "error": { "code": "...", "message": "..." } }`，不得泄露内部错误。
- onboarding 数据属于敏感健康信息：不得写入日志、不得进入分析事件、不得明文返回给无关调用方。
- 客户端与服务端都做校验；服务端校验是数据完整性保障，客户端校验只是 UX。
- 不得杜撰临床阈值；范围来自产品规格（age 13–100、height 100–250 cm、weight 30–300 kg）。
- 完成流程必须可重入：重复提交不得生成重复计划；只有全部服务端操作成功后才标记 completed。
- 不得引入新依赖（单位换算用自建 `packages/units`）。
- Web 与 Mobile 共用同一份问题与文案（`packages/onboarding-content`），两端不得各写一份。
- TypeScript strict；Web 使用既有 Tailwind token 与 Plus Jakarta Sans；Mobile 使用既有 `ThemedText`/`Spacing` 约定。

## Review Focus

1. 未认证调用 onboarding 接口 → 必须 401，且不泄露任何用户数据。
2. 重复调用 `POST /onboarding/complete` → 幂等，返回同一份计划，不得产生第二条计划记录。
3. 缺少必需字段时完成 → 必须 400 `ONBOARDING_INCOMPLETE`，且不得把状态置为 COMPLETED。
4. 计划生成失败 → 状态保持可重试，用户已填答案不得丢失。
5. 客户端传入越界数值（年龄 5、身高 900） → 服务端拒绝，即使客户端已放行。
6. 单位切换后回填/保存：提交值必须按用户选择的单位解释，服务端统一归一化为公制存储。

---

## Task 1: 共享契约（types / validation / units / onboarding-content）

**Files:**

- Modify: `packages/types/src/index.ts`
- Modify: `packages/validation/src/index.ts`
- Create: `packages/units/{package.json,tsconfig.json,eslint.config.mjs,src/index.ts,src/index.test.ts}`
- Create: `packages/onboarding-content/{package.json,tsconfig.json,eslint.config.mjs,vitest.config.ts,src/*.ts}`

**Interfaces:**

- Produces: `packages/types` 导出 onboarding 枚举（`Goal`、`ActivityLevel`、`TrainingExperience`、`WorkoutLocation`、`Equipment`、`WorkoutPreference`、`NutritionStyle`、`FoodContext`、`SleepRange`、`TrainingTime`、`UnitSystem`、`PhysiologicalProfile`、`DietaryRestrictionCategory`）、`OnboardingStep`、`OnboardingStatus`、`OnboardingProfile`、`OnboardingStateResponse`、`OnboardingDraftRequest`、`InitialPlan`、`PlanSummary`、`OnboardingErrorCode`。
- Produces: `packages/validation` 导出 `onboardingDraftSchema`（单步/整体草稿校验）、`onboardingProfileSchema`（归一化后的服务端档案校验）、`ONBOARDING_STEPS`、`REQUIRED_FIELDS_BY_STEP`。
- Produces: `packages/units` 导出 `toCentimeters`、`toKilograms`、`fromCentimeters`、`fromKilograms`、`formatHeight`、`formatWeight`、`parseHeightInput`、`parseWeightInput`。
- Produces: `packages/onboarding-content` 导出 `QUESTION_STEPS`、`nextStep`、`previousStep`、`stepNumber`、`TOTAL_STEPS`、各步骤文案与选项文案（`GOAL_OPTIONS` 等）、`STEP_TITLES`、`STEP_LEADS`、`STEP_CONTEXT`、`FIELDSET_LABELS`、`reviewRows`、`toggleValue`，Web 与 Mobile 共用同一份问题与文案。

**Steps:**

- [x] 写 `packages/units` 单测（cm↔in、kg↔lb 往返、输入解析拒绝空串与非法值），运行 `pnpm --filter @aivo/units test` 观察失败。
- [x] 实现 `packages/units`，运行测试通过。
- [x] 写 `packages/validation` 单测：合法草稿通过、越界年龄/身高/体重被拒、未知枚举被拒、`workoutDaysPerWeek` 只允许 1–7、`workoutDurationMinutes` 只允许 20/30/45/60/75。
- [x] 在 `packages/types` 增加 onboarding 类型与 `ApiErrorCode` 联合类型；在 `packages/validation` 增加 zod schema 并导出。
- [x] 运行 `pnpm --filter @aivo/types check-types`、`pnpm --filter @aivo/validation test`、`pnpm --filter @aivo/validation check-types`。

## Task 2: API 数据层（迁移 + 仓储）

**Files:**

- Create: `apps/api/migrations/0002_aivo_onboarding.sql`
- Modify: `apps/api/src/db/types.ts`
- Create: `apps/api/src/db/repositories/onboarding.repository.ts`
- Modify: `apps/api/test/fakes/memory.ts`

**Interfaces:**

- Produces: `OnboardingRepository` 接口（`findProfile`、`saveProfile`、`createInitialPlan`、`findInitialPlan`）与 `ProfileRow`、`InitialPlanRow`。
- Produces: `createD1OnboardingRepository(db)`。

**Steps:**

- [x] 写迁移：`onboarding_profile`（`user_id` 主键、`status`、`data` JSON、`updated_at`、`completed_at`）与 `initial_plan`（`id`、`user_id`、`data` JSON、`created_at`，`user_id` 唯一索引保证一人一份初始计划）。
- [x] 实现 D1 仓储，全部语句使用绑定参数。
- [x] 在 `test/fakes/memory.ts` 增加内存版仓储。
- [x] 运行 `pnpm --filter api test` 保持全绿。

## Task 3: API 领域层（OnboardingService / PlanService）

**Files:**

- Create: `apps/api/src/features/onboarding/onboarding.errors.ts`
- Create: `apps/api/src/features/onboarding/plan.service.ts`
- Create: `apps/api/src/features/onboarding/onboarding.service.ts`
- Create: `apps/api/src/features/onboarding/plan.service.test.ts`
- Create: `apps/api/src/features/onboarding/onboarding.service.test.ts`

**Interfaces:**

- Produces: `PlanService.generate(profile): InitialPlan`（确定性；缺 `age`/`heightCm`/`weightKg`/`physiologicalProfile` 时 `nutrition` 为 `null`）。
- Produces: `OnboardingService.getState(userId)`、`saveDraft(userId, draft)`、`complete(userId)`。
- Produces: `OnboardingError`（`code` ∈ `OnboardingErrorCode`，`status`）。

**Steps:**

- [x] 写 `PlanService` 测试：目标修正（减脂 −15%、增肌 +10%）、活动系数、蛋白质 g/kg、步数目标、缺生理输入时 `nutrition === null`。
- [x] 实现 `PlanService`，测试通过。
- [x] 写 `OnboardingService` 测试：草稿合并保存、完成校验缺失字段报错、重复完成幂等（`createInitialPlan` 只调用一次）。
- [x] 实现 `OnboardingService`，测试通过。

## Task 4: API 路由层

**Files:**

- Create: `apps/api/src/features/onboarding/onboarding.routes.ts`
- Create: `apps/api/src/features/onboarding/onboarding.routes.test.ts`
- Modify: `apps/api/src/index.ts`
- Modify: `apps/api/src/middleware/error.middleware.ts`

**Interfaces:**

- Produces: `GET /onboarding`、`PUT /onboarding`、`POST /onboarding/dismiss`、`POST /onboarding/complete`（均需认证）。
- Consumes: `requireAuth`、`OnboardingService`。

**Steps:**

- [x] 写路由测试：未认证 401、GET 返回状态与 `currentStep`、PUT 保存草稿、非法草稿 400、complete 成功返回计划、重复 complete 幂等、缺字段 complete 400。
- [x] 实现路由（薄层：取参 → 校验 → 调 service → 映射响应）。
- [x] 在 `index.ts` 挂载 `/onboarding/*`，沿用 auth 的 CORS 规则。
- [x] 运行 `pnpm --filter api test` 与 `check-types`。

## Task 5: Web 客户端

**Files:**

- Create: `apps/web/src/features/onboarding/api.ts`
- Create: `apps/web/src/features/onboarding/components/{onboarding-progress,choice-card,number-stepper,onboarding-shell}.tsx`
- Create: `apps/web/src/features/onboarding/onboarding-flow.tsx`
- Create: `apps/web/app/onboarding/page.tsx`
- Modify: `apps/web/app/app/page.tsx`（未完成 onboarding 时跳转到 `/onboarding`）
- Create: `apps/web/e2e/onboarding.spec.ts`
- Create: `packages/onboarding-content/*`（步骤、选项文案、Review 摘要，Web 与 Mobile 共用）

**Steps:**

- [x] 写 Playwright 用例（拦截 API）：新用户完成必需步骤 → Review → 生成计划 → Plan Ready；已完成用户不进入 onboarding。
- [x] 实现 API client 与步骤定义（步骤顺序、条件显示目标体重、必需字段标记）。
- [x] 实现组件与页面：进度条、可选卡片、年龄/身高/体重输入、Review 可编辑、生成中状态、Plan Ready。
- [x] 运行 `pnpm --filter web test`、`check-types`、`lint`、`test:e2e`。

## Task 6: Mobile 客户端

**Files:**

- Create: `apps/mobile/src/features/onboarding/api.ts`
- Create: `apps/mobile/src/features/onboarding/theme.ts`
- Create: `apps/mobile/src/features/onboarding/guard.ts`
- Create: `apps/mobile/src/features/onboarding/hooks/use-onboarding.tsx`
- Create: `apps/mobile/src/features/onboarding/components/{typography,choice-card,number-stepper,onboarding-progress}.tsx`
- Create: `apps/mobile/src/features/onboarding/screens/onboarding-screen.tsx`
- Create: `apps/mobile/src/app/(onboarding)/{_layout.tsx,onboarding.tsx}`
- Modify: `apps/mobile/src/app/_layout.tsx`（认证后未完成 onboarding → 进入 onboarding 分组）
- Modify: `apps/mobile/src/features/auth/hooks/use-auth.tsx`（暴露 `getToken`，供其他 feature 取 bearer 凭证）

**Steps:**

- [x] 实现 API client（Bearer 凭证）与 onboarding context（draft 与服务端 profile 分离）。
- [x] 实现步骤渲染组件与屏幕（安全区、键盘避让、大触控目标、进度条、返回与“稍后继续”）。
- [x] 修改根布局的 onboarding 守卫（`resolveOnboardingGuard`，纯函数且可单测）。
- [x] 运行 `pnpm --filter mobile test`、`check-types`、`lint`。

## Task 7: 端到端校验与文档

**Files:**

- Modify: `docs/features/onboarding.md`（如实现与规格存在偏差则补充说明）
- Modify: `docs/plans/2026-11-12-onboarding.md`（本文件）

**Steps:**

- [x] 运行 `pnpm lint`、`pnpm check-types`、`pnpm test`。
- [x] 用 Playwright 实际跑通 Web onboarding 流程。
- [x] 用 Expo Web 目标实际跑通 Mobile onboarding 流程（布局、触控目标、无 console 错误）。
- [x] 复核 diff，删除临时代码。

---

## 实现结果与规格的偏差

1. **新增共享包 `packages/onboarding-content`。** 规格建议 Web 与 Mobile 各自维护选项文案与步骤定义。为了避免两端漂移，步骤顺序、选项文案、Review 摘要与 `toggleValue` 统一放在 `packages/onboarding-content`，两端只保留各自的渲染层。
2. **退出流程使用 `dismissed` 标记。** 规格要求用户可以中途退出且能继续。服务端在 `onboarding_profile` 上保存 `dismissed`，`GET /onboarding` 一并返回，客户端据此决定是进入 onboarding 还是进入主应用，避免“退出后立刻被弹回”的循环。
3. **恢复步骤由服务端计算。** `GET /onboarding` 返回的 `currentStep` 是“存储步骤”与“第一个仍缺必填答案的步骤”中更早的一个，因此部分完成的 onboarding 不会被静默跳过。
4. **缺少生理输入时不产出热量目标。** 当 `age` / `heightCm` / `weightKg` / `physiologicalProfile` 不完整时，`PlanService` 返回 `nutrition: null`，只产出训练与活动目标，不杜撰数值。
5. **Mobile 的路由文件名为 `onboarding.tsx` 而非 `index.tsx`。** Expo Router 下 `(onboarding)/index.tsx` 会与 `(tabs)/index.tsx` 争抢 `/` 路径。
