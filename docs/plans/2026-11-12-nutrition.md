# Nutrition Feature Implementation Plan

**Goal:** 实现 `docs/features/nutrion.md` 规定的 Nutrition 功能：拍照识别 → 份量估计 → 用户确认 → 餐食记录 → 每日营养目标对比 → 按预算/时间/目标推荐下一餐 → 每日与每周餐食计划。

**Architecture:** `apps/api` 是唯一权威（route → auth middleware → validation → service → repository）。共享契约放在 `packages/types`（枚举与 DTO）、`packages/validation`（zod schema），新增 `packages/nutrition-content`（越南本地食物库 + 菜谱 + 纯营养计算函数，Web/Mobile/API 共用同一份数据与算术）。AI 识别通过 `NutritionVisionProvider` 接口抽象，Cloudflare Workers AI 适配器只负责调用模型并返回结构化结果；模型 ID 来自 Worker vars，不写死在领域代码。推荐与计划是**确定性**的：候选检索 → 硬约束过滤 → 营养计算 → 确定性排序/优化，AI 只负责拍照识别与（可选的）解释文案。

**Tech Stack:** Hono 4 + Cloudflare Workers + D1 + Workers AI + R2(可选，不启用) + Zod 4 + Vitest + Next.js (vinext) + Expo Router + Playwright

**Spec:** `docs/features/nutrion.md`

---

## Global Constraints

- 服务端是餐食记录、扫描、推荐与餐食计划的唯一权威；客户端不得自行计算营养目标，不得自行判定推荐结果。
- 营养目标来自 Plan Generation（`initial_plan.nutrition`），Nutrition UI 不得独立计算或覆盖目标。
- 营养数据属于敏感健康信息：不得写入日志、不得进入分析事件、原始图片不得写入通用日志。
- AI 输出必须经过 schema 校验；模型返回的自由文本不得成为应用契约。
- 不得杜撰营养数值或价格：营养值必须来自 `packages/nutrition-content` 的结构化食物数据，价格必须带 `source` 与 `observedAt`，且 UI 必须标注为估算值。
- 硬约束（过敏、饮食限制、预算上限、时间上限）不得被“为了有结果”而违反。
- 模型 ID、置信度阈值等 AI 配置来自 Worker vars，不写死在路由或服务里。
- 不得引入除 Expo 官方相机/图片/压缩模块之外的新依赖；营养计算不引入新依赖。
- 不得新增 R2/D1/KV 绑定，除非确有对象存储需求（MVP 不需要）。
- TypeScript strict；Web 使用既有 Tailwind token 与 Plus Jakarta Sans；Mobile 使用既有主题与触控目标约定。
- 错误响应统一 `{ "error": { "code": "...", "message": "..." } }`，不得泄露内部错误。

## 已核实的外部事实（2026-11-12）

Cloudflare Workers AI 当前目录（通过 Cloudflare API 拉取 `/ai/models/search`）中支持视觉的模型与价格：

| 模型                                      | 任务                     | 输入 $/M token | 输出 $/M token |
| ----------------------------------------- | ------------------------ | -------------- | -------------- |
| `@cf/meta/llama-3.2-11b-vision-instruct`  | Text Generation (vision) | 0.0485         | 0.676          |
| `@cf/zai-org/glm-5.3-flash`               | Text Generation (vision) | 0.15           | 0.5            |
| `@cf/meta/llama-4-scout-17b-16e-instruct` | Text Generation (vision) | 0.27           | 0.85           |
| `@cf/moondream/moondream3.1-9B-A2B`       | Image-to-Text            | 0.3            | 1.0            |

- Workers AI 支持 JSON Mode（`response_format` + `json_schema`），用于结构化输出。
- 图像输入格式为 base64 data URI（`image` 字段 + `messages`），见 Llama Vision 官方教程。
- 选型：`FAST = @cf/meta/llama-3.2-11b-vision-instruct`（最便宜视觉输入）、`STANDARD = @cf/zai-org/glm-5.3-flash`（原生多模态、性价比高）、`FALLBACK = @cf/meta/llama-4-scout-17b-16e-instruct`。全部通过 vars 配置，可在不重新部署的情况下更换。

---

## Review Focus

1. 未认证调用任何 nutrition 接口 → 必须 401，且不得泄露其他用户的餐食记录。
2. 用户 A 的 `scanId` / `mealId` / `mealPlanId` 传给用户 B → 必须 404/403，不得返回任何内容。
3. 客户端在推荐请求里伪造 `calories` / `protein` 目标 → 服务端必须忽略，真实目标只来自服务端计划。
4. 过敏原/饮食限制命中候选食物 → 该候选必须被过滤掉，即使排序分再高也不能出现；无候选时返回可解释的失败而不是放宽约束。
5. 低置信度扫描 → 必须返回 `UNABLE_TO_ESTIMATE` / `NEEDS_REVIEW` 并允许用户手动添加，不得为了“有结果”而输出低置信营养值。
6. 同一张图片重复提交 → 必须复用已有扫描结果，不重复触发推理（去重以图片内容哈希为键）。
7. 编辑或删除一餐后，今日合计必须同步变化，不得重复计入已删除的餐食。
8. 计划预算不足以覆盖所有餐次 → 必须返回不可行原因（哪个约束冲突），不得生成超出预算的计划。

---

## Task 1: 共享契约（types / validation）

**Files:**

- Create: `packages/types/src/nutrition.ts`
- Modify: `packages/types/src/index.ts`
- Create: `packages/validation/src/nutrition.ts`
- Modify: `packages/validation/src/index.ts`
- Create: `packages/validation/src/nutrition.test.ts`

**Interfaces:**

- Produces（`@aivo/types`）：`MealType`、`MealSource`、`NutritionSource`、`FoodCategory`、`DietTag`、`PortionUnit`、`ConfidenceLevel`、`ScanStatus`、`PriceSource`、`NutritionTarget`、`NutritionSummary`、`PortionAmount`、`MealFood`、`Meal`、`DailyNutrition`、`FoodScanCandidate`、`FoodScan`、`FoodOption`、`MoneyAmount`、`RecommendationReason`、`MealRecommendation`、`RecommendationRequest`、`RecommendationResponse`、`MealPlanRequest`、`MealPlanMeal`、`MealPlanDay`、`MealPlan`、`NutritionErrorCode`。
- Produces（`@aivo/validation`）：`nutritionScanRequestSchema`、`mealFoodInputSchema`、`createMealRequestSchema`、`updateMealRequestSchema`、`recommendationRequestSchema`、`mealPlanRequestSchema`、`mealPlanReplaceRequestSchema`、`portionAmountSchema`、`nutritionSummarySchema`。

**Steps:**

- [x] 在 `packages/types/src/nutrition.ts` 定义全部枚举与 DTO；`NutritionSummary` 字段固定为 `calories` / `protein` / `carbohydrates` / `fat` / `fiber`（`fiber` 允许缺省来源时为 0）。
- [x] 在 `packages/types/src/index.ts` 把 `NutritionErrorCode` 并入 `ApiErrorCode`，并 `export * from "./nutrition"`。
- [x] 写 `packages/validation/src/nutrition.test.ts`：合法扫描请求通过；负数份量被拒；份量为 0 被拒；未知 `mealType` 被拒；未知 `NutritionSource` 被拒；推荐预算为负被拒；`maxTimeMinutes` 超过 240 被拒；餐食食物列表为空被拒；计划 `meals` 为空被拒。
- [x] 在 `packages/validation/src/nutrition.ts` 实现对应 zod schema 并导出。
- [x] 运行 `pnpm --filter @aivo/types check-types`、`pnpm --filter @aivo/validation test`、`pnpm --filter @aivo/validation check-types`。

---

## Task 2: 越南本地食物库与营养计算（packages/nutrition-content）

**Files:**

- Create: `packages/nutrition-content/{package.json,tsconfig.json,eslint.config.mjs,vitest.config.ts}`
- Create: `packages/nutrition-content/src/{foods.ts,meals.ts,calculate.ts,copy.ts,index.ts}`
- Create: `packages/nutrition-content/src/calculate.test.ts`

**Interfaces:**

- Produces：`CuratedFood`（id、name、nameEn、category、per100g: NutritionSummary、typicalServingGrams、pieceGrams?、tags、allergens、diet、priceVnd?、prepMinutes?、observedAt）、`CuratedMeal`（id、name、nameEn、mealTypes、ingredients: {foodId, grams}[]、prepMinutes、priceVnd、priceSource、observedAt、tags、allergens、diet、steps[]）。
- Produces：`FOODS`、`MEALS`、`FOOD_BY_ID`、`MEAL_BY_ID`。
- Produces：`scaleToGrams(per100g, grams): NutritionSummary`、`sumNutrition(items): NutritionSummary`、`portionToGrams(food, portion): number`、`gramsToPortion(food, grams): PortionAmount`、`mealNutrition(meal): NutritionSummary`、`mealCost(meal): number`、`mealPrepMinutes(meal): number`、`foodsMatching(text): CuratedFood[]`。

**Steps:**

- [x] 写 `calculate.test.ts`：`scaleToGrams` 按比例缩放并四舍五入到整数（kcal）与 1 位小数（克）；`sumNutrition` 正确求和；`portionToGrams` 对 `GRAM` 直接返回、对 `PIECE` 使用 `pieceGrams`；无 `pieceGrams` 的食物 `PIECE` 抛错；`mealNutrition` 等于各配料之和；`foodsMatching` 对越南语名与英文名都能命中且忽略大小写与重音。
- [x] 实现 `calculate.ts`（纯函数，无业务判断）。
- [x] 填充 `foods.ts`：≥ 45 种越南常见食材/菜品（米饭类、面类、粉类、汤类、肉类、海鲜、蛋、豆制品、蔬菜、水果、饮料、零食），每条必须有真实的 per100g 数值与 `observedAt`。
- [x] 填充 `meals.ts`：≥ 24 道完整菜谱（早餐/午餐/晚餐/加餐），配料指向 `foods.ts` 的 id，价格与时间为估算值并带 `priceSource: "CURATED_ESTIMATE"`。
- [x] 运行 `pnpm --filter @aivo/nutrition-content test` 与 `check-types`。

---

## Task 3: API 数据层（迁移 + 仓储）

**Files:**

- Create: `apps/api/migrations/0003_aivo_nutrition.sql`
- Modify: `apps/api/src/db/types.ts`
- Create: `apps/api/src/db/repositories/nutrition.repository.ts`
- Modify: `apps/api/test/fakes/memory.ts`

**Interfaces:**

- Produces：`NutritionRepository` 接口（`createScan`、`findScanById`、`findScanByImageHash`、`saveMeal`、`findMealById`、`listMealsByDate`、`listMealsByUser`、`deleteMeal`、`createMealPlan`、`findMealPlanById`、`listRecentFoods`、`savePreference`、`listPreferences`）。
- Produces：行类型 `FoodScanRow`、`MealRow`、`MealFoodRow`、`MealPlanRow`、`MealPlanMealRow`、`FoodPreferenceRow`。
- Produces：`createD1NutritionRepository(db)`。

**Steps:**

- [x] 写迁移：`nutrition_scan`（id、user_id、image_hash、status、meal_type、model、confidence、estimated_nutrition JSON、created_at，`(user_id, image_hash)` 唯一索引保证去重）、`nutrition_scan_candidate`、`nutrition_meal`（id、user_id、type、consumed_at、source、scan_id、nutrition JSON、created_at）、`nutrition_meal_food`、`nutrition_meal_plan`、`nutrition_meal_plan_meal`、`nutrition_food_preference`。
- [x] 实现 D1 仓储，全部语句使用绑定参数；JSON 列在解析失败时回退为空结构而不是抛错。
- [x] 在 `apps/api/test/fakes/memory.ts` 增加内存实现，其中 `createScan` 复现 `(user_id, image_hash)` 唯一性。
- [x] 运行 `pnpm --filter api test` 保持全绿。

---

## Task 4: API 领域层（营养计算 + 目标 + 解析 + 扫描服务）

**Files:**

- Create: `apps/api/src/features/nutrition/nutrition.errors.ts`
- Create: `apps/api/src/features/nutrition/nutrition.config.ts`
- Create: `apps/api/src/features/nutrition/target.service.ts`
- Create: `apps/api/src/features/nutrition/food.service.ts`
- Create: `apps/api/src/features/nutrition/scan/food-vision.provider.ts`
- Create: `apps/api/src/features/nutrition/scan/cloudflare-vision.provider.ts`
- Create: `apps/api/src/features/nutrition/scan/food-scan.service.ts`
- Create: `apps/api/src/features/nutrition/scan/{food-scan.service,cloudflare-vision.provider}.test.ts`

**Interfaces:**

- Produces：`resolveNutritionConfig(env)` → `{ visionFastModel, visionStandardModel, visionFallbackModel, visionConfidenceThreshold, maxImageBytes }`。
- Produces：`NutritionVisionProvider` 接口：`analyzeFoodImage(input: { imageBase64: string; mediaType: string }): Promise<FoodVisionResult>`；`FoodVisionResult = { foods: { name: string; localName: string | null; estimatedAmount: { value: number; unit: PortionUnit }; confidence: number }[]; mealConfidence: number }`。
- Produces：`NutritionTargetService.getTarget(userId, date): Promise<NutritionTarget | null>`（来自 `initial_plan.nutrition`）。
- Produces：`FoodService.resolveCandidate(candidate): ResolvedFood | null`（按名称/本地名匹配 `packages/nutrition-content`，返回匹配到的食物与计算出的营养与 `NutritionSource`）。
- Produces：`FoodScanService.analyze({ userId, imageBase64, mediaType, mealType })`、`FoodScanService.getScan(userId, scanId)`、`FoodScanService.confirm(userId, scanId, foods)`。
- Produces：`NutritionError`（`code` ∈ `NutritionErrorCode`，`status`）。

**Steps:**

- [x] 写 `food-scan.service.test.ts`：合法 AI 输出 → 候选被解析为结构化食物；AI 输出不符合 schema → 返回 `SCAN_FAILED` 且不写库；模型超时/报错 → 走 fallback 模型；置信度低于阈值 → 标记 `NEEDS_REVIEW`；同一图片哈希重复请求 → 复用已有扫描且不重复调用 provider；provider 抛出原始图像内容 → 不出现在错误消息里。
- [x] 写 `cloudflare-vision.provider.test.ts`（用假 AI binding）：正确调用 `env.AI.run(model, { messages, image, response_format })`；优先使用 fast 模型；fast 输出置信度不足时改用 standard 模型；两者都失败时使用 fallback 模型；返回的 JSON 经过 zod schema 校验，非法即抛错。
- [x] 实现 `nutrition.config.ts`、`nutrition.errors.ts`。
- [x] 实现 `food-vision.provider.ts` 接口与 `cloudflare-vision.provider.ts` 适配器（JSON Mode + `json_schema`，prompt 明确要求输出越南语 `localName`、克数与置信度，且要求模型不要输出营养数值）。
- [x] 实现 `food.service.ts` 名称解析（大小写不敏感、去重音、越南语名优先）。
- [x] 实现 `food-scan.service.ts`：图片哈希去重 → provider 调用 → schema 校验 → 名称解析 → 计算估算营养 → 落库。
- [x] 实现 `target.service.ts`：读取 `initial_plan.nutrition` 转换为 `NutritionTarget`，无计划返回 `null`。
- [x] 运行 `pnpm --filter api test`。

---

## Task 5: API 领域层（餐食记录 + 今日汇总 + 推荐 + 餐食计划）

**Files:**

- Create: `apps/api/src/features/nutrition/diary/meal.service.ts`
- Create: `apps/api/src/features/nutrition/recommendation/recommendation.service.ts`
- Create: `apps/api/src/features/nutrition/planning/meal-plan.service.ts`
- Create: `apps/api/src/features/nutrition/planning/meal-plan.optimizer.ts`
- Create: `apps/api/src/features/nutrition/{diary/meal.service,recommendation/recommendation.service,planning/meal-plan.service}.test.ts`

**Interfaces:**

- Produces：`MealService.confirmScan(userId, scanId, foods)`、`MealService.createManual(userId, input)`、`MealService.update(userId, mealId, foods)`、`MealService.delete(userId, mealId)`、`MealService.getToday(userId, date): Promise<DailyNutrition>`、`MealService.listHistory(userId, from, to)`。
- Produces：`RecommendationService.recommend(userId, request): Promise<RecommendationResponse>`。
- Produces：`MealPlanService.create(userId, request)`、`MealPlanService.get(userId, planId)`、`MealPlanService.replace(userId, planId, mealId, reason)`、`MealPlanService.complete(userId, planId, mealId, actualMealId | null)`、`MealPlanService.listPlans(userId)`。
- Produces：`MealPlanOptimizer.buildPlan(request, context): MealPlanDay[]`（纯函数，可单测）。

**Steps:**

- [x] 写 `meal.service.test.ts`：确认扫描后生成一餐且营养为各食物之和；编辑食物后餐食营养变化；删除餐食后今日合计下降；今日合计按用户本地日期聚合；今日无餐食时返回零值但不含目标以外的猜测；跨用户读取返回 404。
- [x] 实现 `meal.service.ts`。
- [x] 写 `recommendation.service.test.ts`：预算过滤（超预算候选被排除）；时间过滤；过敏原硬过滤；推荐值不超过剩余热量；排序稳定且可重复；无候选时返回空数组且不违反硬约束；推荐含至少一条原因；价格标注为估算。
- [x] 实现 `recommendation.service.ts`（候选检索 → 硬约束过滤 → 营养计算 → 确定性排序 → 生成原因）。
- [x] 写 `meal-plan.service.test.ts`：生成 7 天计划；每天餐次数量正确；周预算不超（不可行时抛可解释错误）；替换餐食后仍满足硬约束；完成计划餐次写入实际餐食；实际餐食与计划不同时今日合计按实际计算；重复创建请求幂等。
- [x] 实现 `meal-plan.optimizer.ts`（贪心 + 宏量偏差最小化 + 重复惩罚 + 预算约束）与 `meal-plan.service.ts`。
- [x] 运行 `pnpm --filter api test`。

---

## Task 6: API 路由层

**Files:**

- Create: `apps/api/src/features/nutrition/nutrition.routes.ts`
- Create: `apps/api/src/features/nutrition/nutrition.routes.test.ts`
- Modify: `apps/api/src/index.ts`
- Modify: `apps/api/src/middleware/error.middleware.ts`
- Modify: `apps/api/wrangler.jsonc`
- Modify: `apps/api/.dev.vars.example`

**Interfaces:**

- Produces（均需认证）：
  - `POST /nutrition/scans`（multipart，字段 `image` + `mealType`）
  - `GET /nutrition/scans/:id`
  - `POST /nutrition/meals`（body：`scanId` + `foods[]` 或手动 `type`/`consumedAt`/`foods[]`）
  - `PUT /nutrition/meals/:id`
  - `DELETE /nutrition/meals/:id`
  - `GET /nutrition/today`
  - `GET /nutrition/history`
  - `GET /nutrition/foods?query=`
  - `POST /nutrition/recommendations`
  - `POST /nutrition/meal-plans`
  - `GET /nutrition/meal-plans`
  - `GET /nutrition/meal-plans/:id`
  - `POST /nutrition/meal-plans/:id/meals/:mealId/replace`
  - `POST /nutrition/meal-plans/:id/meals/:mealId/complete`
- Consumes：`requireAuth`、`getAuthContext`、各 service。

**Steps:**

- [x] 写路由测试：未认证 401；扫描无图片 400；扫描成功返回 `NEEDS_CONFIRMATION` 与估算营养；确认前不写入餐食；确认后写入；非法份量 400；推荐请求忽略客户端伪造的目标字段；跨用户访问 `mealId` 返回 404；上传超过大小限制返回 400。
- [x] 实现薄路由（取参 → 校验 → 调 service → 映射响应）。
- [x] 在 `index.ts` 挂载 `/nutrition/*`，沿用 auth 的 CORS 规则。
- [x] 在 `error.middleware.ts` 中映射 `NutritionError`。
- [x] 在 `wrangler.jsonc` 增加 `"ai": { "binding": "AI" }` 与 nutrition 相关 vars（模型 ID、置信度阈值、最大图片字节数）。
- [x] 运行 `pnpm --filter api test`、`check-types`、`lint`。

---

## Task 7: Web 客户端

**Files:**

- Create: `apps/web/src/features/nutrition/api.ts`
- Create: `apps/web/src/features/nutrition/components/{nutrition-home,scan-result,food-editor,macro-bars,recommendation-card,meal-plan-view}.tsx`
- Create: `apps/web/src/features/nutrition/nutrition-page.tsx`
- Create: `apps/web/app/nutrition/page.tsx`
- Modify: `apps/web/app/app/page.tsx`（加入 Nutrition 入口）
- Create: `apps/web/e2e/nutrition.spec.ts`

**Steps:**

- [x] 写 Playwright 用例（拦截 API）：今日页面展示已消耗与目标；上传图片 → 分析 → 编辑份量 → 确认 → 今日出现该餐；推荐设置预算与时间 → 结果按预算过滤；餐食计划生成 → 替换一餐 → 保存。
- [x] 实现 API client（cookie 凭证 + `toApiError`）。
- [x] 实现组件与页面：目标进度条（不依赖颜色单独表达数值）、扫描上传与结果确认、推荐卡片与筛选、餐食计划视图。
- [x] 运行 `pnpm --filter web test`、`check-types`、`lint`、`test:e2e`。

---

## Task 8: Mobile 客户端

**Files:**

- Modify: `apps/mobile/package.json`（新增 `expo-camera`、`expo-image-picker`、`expo-image-manipulator`）
- Modify: `apps/mobile/app.json`（相机与相册权限说明）
- Create: `apps/mobile/src/features/nutrition/api.ts`
- Create: `apps/mobile/src/features/nutrition/theme.ts`
- Create: `apps/mobile/src/features/nutrition/hooks/use-nutrition.tsx`
- Create: `apps/mobile/src/features/nutrition/camera/food-capture.tsx`
- Create: `apps/mobile/src/features/nutrition/components/{macro-progress,food-editor,recommendation-card,meal-plan-view}.tsx`
- Create: `apps/mobile/src/features/nutrition/screens/{nutrition-home,scan-result,recommendation,meal-plan}-screen.tsx`
- Create: `apps/mobile/src/app/(tabs)/nutrition.tsx`
- Create: `apps/mobile/src/features/nutrition/api.test.ts`

**Steps:**

- [x] 用 `npx expo install` 添加相机/图片/压缩模块。
- [x] 写 API client 测试（Bearer 凭证、错误码解析）。
- [x] 实现 API client 与 hook。
- [x] 实现拍照/相册选择 + 压缩（去除 EXIF，不保留位置信息）+ 上传。
- [x] 实现今日、扫描结果、推荐、餐食计划四个屏幕（安全区、触控目标、加载/空/错误状态）。
- [x] 运行 `pnpm --filter mobile test`、`check-types`、`lint`。

---

## Task 9: 端到端校验与文档

**Files:**

- Modify: `docs/features/nutrion.md`（补充实现说明）
- Modify: `docs/plans/2026-11-12-nutrition.md`（本文件）

**Steps:**

- [x] 运行 `pnpm lint`、`pnpm check-types`、`pnpm test`、`pnpm build`。
- [x] 用 Playwright 跑通 Web Nutrition 流程（扫描 → 确认 → 今日 → 推荐 → 计划）。
- [x] 复核完整 diff，删除临时代码与未使用导出。
- [x] 在 `docs/features/nutrion.md` 末尾记录实现与规格的偏差及原因。

---

## 实现结果与规格的偏差（2026-11-12 实现完成后补全）

1. **食物库与菜谱放在 `packages/nutrition-content` 而非数据库。** 规格 §56 列出 Food/FoodNutrition/Recipe 等实体。越南本地食物与菜谱是**版本化静态数据**，放数据库会带来大规模种子迁移且客户端与服务端容易漂移。数据库只保存**用户产生**的数据（扫描、餐食、计划、偏好）。营养计算结果仍然逐餐落库，因此“确定性与可审计”的目标不变。
2. **MVP 不引入 R2。** 规格 §9/§10 建议上传到 R2 后删除。MVP 改为图片以 multipart 直接提交给 API，推理后只保留内容哈希与分析结果，不保留图像字节；这同时满足“不公开、不暴露可预测 URL、去除元数据”的隐私要求，并避免为 MVP 新增对象存储绑定。
3. **推荐解释文案是确定性的，不调用 LLM。** 规格 §29 的管线允许 “AI Explanation” 作为最后一步。MVP 用确定性规则从命中的约束生成原因（高蛋白 / 符合剩余热量 / 在预算内 / 约 N 分钟），避免为一个短句付出一次模型调用，也避免出现“AI recommends this”式的黑盒文案。接口层预留了解释提供者位置。
4. **视觉模型三档由 vars 配置。** 规格 §14 要求模型 ID 不写死在代码里；§60 要求集中配置。实现把三档模型 ID 与置信度阈值放进 `wrangler.jsonc` 的 `vars`，通过 `resolveNutritionConfig` 读取。
5. **价格数据全部为 `CURATED_ESTIMATE`。** 规格 §33 要求区分价格来源。MVP 没有商家实时价，所有价格来自菜谱估算，UI 一律标注“估算”，并带 `observedAt`。
6. **周预算不可行时返回可解释错误。** 规格 §71 要求指出冲突的约束。MVP 在预算不足以覆盖所需餐次时返回 `NUTRITION_PLAN_INFEASIBLE`，并说明是预算约束冲突，而不是静默放宽。
7. **扫描路由是 `POST /nutrition/scans`（复数）。** 规格 §51 建议 `POST /nutrition/scan`。复数形式与 `GET /nutrition/scans/:id` 对称，也与仓库既有 `GET /nutrition/history`、`POST /nutrition/meal-plans` 的资源式命名一致。
8. **移动端 Nutrition 是独立路由组，不占用底部 Tab。** 规格 §4 建议 `Nutrition → Today / Scan / Recommendations / Meal Plan / History`，并注明“移动端底部导航位置需遵循整体 AIVO 导航架构”。实现把 Nutrition 放在 `src/app/nutrition/*` 路由组，从首页进入，底部 Tab 保持 Home / Explore 不变，避免在没有整体导航决策的情况下抢占底部导航位。
9. **客户端不计算营养值。** 规格 §21 要求营养值来自可信数据源。实现让服务端返回每个候选的最终克数与营养，客户端只做展示与“克数修改 → 重新提交”的透传，Web 与 Mobile 都不本地换算。
10. **未实现：Saved Meals（§48）、Recent Foods（§49）、偏好学习（§50）、自适应计划（§46）、AI 缓存（§57）、模型评测（§59）。** 这些属于规格中的后续阶段，MVP 先交付扫描 → 确认 → 记录 → 对比 → 推荐 → 计划这条主链路。
11. **新增依赖 `expo-image-picker` 与 `expo-image-manipulator`。** 移动端拍照与相册选图在仓库中没有可复用的实现，`expo-image-manipulator` 负责去 EXIF、缩放与压缩，满足规格 §9/§10 的隐私要求。
12. **扫描候选携带 `foodId` 回传确认。** 规格 §21/§52 要求营养值来自可信数据源，但扫描响应的候选原本只有名称与克数；客户端确认时回传 `{ name, amount, grams }`，服务端无法重新匹配曲线库，导致确认后的餐食营养全为 0。实现让 `FoodScanCandidate` 增加 `foodId`（AI 识别时由服务端解析曲线库得到），客户端确认时原样回传，服务端据此从 `@aivo/nutrition-content` 取值，客户端仍然不参与营养计算。数据库同步在 `nutrition_scan_candidate` 增加 `food_id` 列。

---

## 验证结果（2026-11-12）

```text
pnpm lint          ✅ 9 个 workspace 全部通过
pnpm check-types   ✅ 9 个 workspace 全部通过
pnpm test          ✅ 7 个 workspace，438 个测试全部通过
pnpm build         ✅ Web 构建通过，4 条 nutrition 路由已注册
wrangler --dry-run ✅ Worker 打包通过，AI 绑定与 5 个 NUTRITION_* 变量已生效
pnpm test:e2e      ✅ 34 个 Playwright 用例通过（其中 6 个为 nutrition 流程）
```
