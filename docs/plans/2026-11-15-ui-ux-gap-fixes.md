# UI/UX Gap Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the 17 audited UI/UX gaps (`U-01` – `U-17`) recorded in `docs/features/ui-ux.md` section 18, across the Web and the Mobile clients.

**Architecture:** The work splits into three independent streams that never touch the same files: (a) a shared error-message layer in `@aivo/i18n` plus the 14 Web screens that consume it, (b) the Mobile localization and navigation stream, and (c) the Web visual-consistency stream (landmarks, radii, colors, number formatting). The `packages/ui` extraction (`U-01`) runs last, after the screens have settled.

**Tech Stack:** TypeScript strict, pnpm, Turborepo, Hono/Cloudflare Workers (API, untouched), Next.js/vinext + React 19 (Web), Expo SDK 58 + React Native 0.88 (Mobile), Vitest + Testing Library, Zod.

**Spec:** [`docs/features/ui-ux.md`](../../docs/features/ui-ux.md) — sections 3 (design system), 5 (navigation), 7 (states), 9 (accessibility), 11 (tokens), 15 (verification), 18 (the open gaps). Implementation notes: [`docs/features/ui-ux-implementation.md`](../../docs/features/ui-ux-implementation.md).

## Global Constraints

- Vietnamese is the default locale (`vi`); English (`en`) is the alternative. Every user-facing sentence comes from `@aivo/i18n`. No API response ever contains a user-facing sentence.
- A raw runtime error message never reaches the user. The screen shows the **localized** copy of the failure.
- A component reads a token, never a hex value. A color change lands in `packages/theme/src/colors.ts`, the `--aivo-*` variables of `apps/web/app/globals.css` and the `Colors` table of `apps/mobile/src/constants/theme.ts` in the same change.
- The forbidden lime `#B7F34A` and gradients **inside** controls stay forbidden (`branding.md` §4.5, §4.6).
- Exactly one `<main>` landmark per page. The shell owns `<main id="main">`.
- Minimum touch target: 44 × 44 pt. Visible `:focus-visible` ring on every interactive element.
- No new dependency. `@aivo/ui` already exists and is the home of the shared primitives.
- TypeScript strict mode. Explicit error handling. No `any`.
- Every behavior change ships with a test that was watched failing first.

## Review Focus

The spec implies these input classes and failure modes. Each line is pinned by a test in the owning task.

1. **A failure with no error code.** The API answers `500` with an HTML body, or the network is down. The client must show the generic localized copy, never `undefined` and never the raw text. → Task 1.
2. **An error code the dictionary does not know.** A code from a newer server must fall back to the generic message, never to the code string itself. → Task 1.
3. **The locale switches while a screen is mounted.** A Vietnamese screen that becomes English must re-render its copy, including an error message that is already on the screen. → Task 1, Task 3.
4. **A numeric value of zero.** Zero is a real measurement; it must render as `0`, not as the "missing" placeholder, and it must not be confused with `null`. → Task 8.
5. **A signed value.** A weight change of `-0.4 kg` keeps its sign and its locale separator, and a change of exactly `0` renders without a `+`. → Task 8.
6. **A date on a chart axis.** A date must read unambiguously in the active locale; `12/03` is ambiguous in English and must not be produced there. → Task 9.
7. **A screen reader on a Web page.** The landmark structure must expose exactly one main region, and the skip link must still reach the content. → Task 7.
8. **The smallest viewport.** At 375 px the Mobile home screen must not overflow horizontally, and its actions must stay reachable with a thumb. → Task 4.

---

## File Structure

### Created

| Path | Responsibility |
| ---- | -------------- |
| `packages/i18n/src/error-message.ts` | Maps an API error code to a localized sentence. The single place that turns a failure into a sentence. |
| `packages/i18n/src/error-message.test.ts` | Its tests. |
| `packages/i18n/src/dictionaries/errors.ts` | The `errors.*` keys: one localized sentence per API error code, plus the generic fallback. |
| `apps/web/src/features/missions/missions-widget.tsx` | *(modified, not created)* |
| `apps/mobile/src/app/(tabs)/profile/appearance/index.tsx` | *(modified)* — routes to the real appearance control. |
| `apps/mobile/src/app/(tabs)/profile/language/index.tsx` | *(modified)* — routes to the real language control. |
| `apps/mobile/src/app/(tabs)/profile/settings.tsx` | *(new)* — the settings route that mounts `SettingsScreen`. |
| `apps/mobile/src/features/settings/settings-screen.tsx` | *(modified)* — reused by the new route. |
| `packages/ui/src/button.tsx` | *(rewritten)* — the shared button primitive. |
| `packages/ui/src/card.tsx` | *(rewritten)* — the shared card primitive. |
| `packages/ui/src/panel.tsx` | *(new)* — the shared surface primitive. |
| `packages/ui/src/empty-state.tsx` | *(new)* — the shared empty state. |
| `packages/ui/src/error-state.tsx` | *(new)* — the shared error state. |
| `packages/ui/src/index.ts` | *(new)* — the public surface of the package. |

### Modified

```text
packages/i18n/src/index.ts                      the new exports
packages/i18n/src/dictionaries/index.ts         the new dictionary
apps/web/src/features/{dashboard,analysis,coach,nutrition,schedule,weekly-report,billing,missions,onboarding}/*   the error state
apps/web/src/features/navigation/app-shell.tsx the landmark owner
apps/web/src/features/dashboard/dashboard-screen.tsx   the landmark, the radii, the numbers
apps/web/src/features/analysis/analysis-dashboard.tsx   the landmark, the radii, the numbers
apps/web/src/features/landing/components/{product-preview,personalization-section}.tsx   the forbidden lime
apps/web/src/features/analysis/charts/chart-data.ts     the locale-aware axis label
apps/mobile/src/features/coach/screens/*.tsx             the hardcoded Vietnamese
apps/mobile/src/app/(tabs)/home/index.tsx                the action bar
apps/mobile/src/constants/theme.ts                       the font
apps/mobile/src/features/*/theme.ts                      the duplicated scales
apps/mobile/src/app/(tabs)/_layout.tsx                   the tab icons
```

---

## Task 1: The Localized Error Message Layer

The foundation. Every other error-state task depends on it.

**Files:**
- Create: `packages/i18n/src/error-message.ts`
- Create: `packages/i18n/src/error-message.test.ts`
- Create: `packages/i18n/src/dictionaries/errors.ts`
- Modify: `packages/i18n/src/index.ts`
- Modify: `packages/i18n/src/dictionaries/index.ts`

**Interfaces:**
- Consumes: `dictionaries`, `TranslationKey` from `./dictionaries`; `Locale` from `./locale`.
- Produces:
  - `apiErrorMessage(locale: Locale, code: string | undefined | null): string` — the localized sentence of a failure. Never returns an empty string, never returns the code, never returns a runtime message.
  - `apiErrorKey(code: string | undefined | null): TranslationKey` — the dictionary key of a failure, so a screen that wants to compose its own sentence can reach it.

- [ ] **Step 1: Write the failing test**

Create `packages/i18n/src/error-message.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { apiErrorKey, apiErrorMessage } from "./error-message";

describe("apiErrorMessage", () => {
  it("returns the Vietnamese sentence of a known code", () => {
    expect(apiErrorMessage("vi", "DASHBOARD_INTERNAL_ERROR")).toBe(
      "Đã xảy ra lỗi. Vui lòng thử lại.",
    );
  });

  it("returns the English sentence of a known code", () => {
    expect(apiErrorMessage("en", "DASHBOARD_INTERNAL_ERROR")).toBe(
      "Something went wrong. Please try again.",
    );
  });

  it("falls back to the generic message for an unknown code", () => {
    expect(apiErrorMessage("vi", "SOME_CODE_FROM_THE_FUTURE")).toBe(
      "Đã xảy ra lỗi. Vui lòng thử lại.",
    );
  });

  it("falls back to the generic message for a missing code", () => {
    expect(apiErrorMessage("vi", undefined)).toBe(
      "Đã xảy ra lỗi. Vui lòng thử lại.",
    );
    expect(apiErrorMessage("vi", null)).toBe(
      "Đã xảy ra lỗi. Vui lòng thử lại.",
    );
    expect(apiErrorMessage("vi", "")).toBe(
      "Đã xảy ra lỗi. Vui lòng thử lại.",
    );
  });

  it("never returns the code itself", () => {
    expect(apiErrorMessage("en", "SOME_CODE_FROM_THE_FUTURE")).not.toContain(
      "SOME_CODE_FROM_THE_FUTURE",
    );
  });

  it("never returns an empty sentence", () => {
    expect(apiErrorMessage("vi", "DASHBOARD_NO_DATA").length).toBeGreaterThan(0);
    expect(apiErrorMessage("en", "DASHBOARD_NO_DATA").length).toBeGreaterThan(0);
  });
});

describe("apiErrorKey", () => {
  it("returns the key of a known code", () => {
    expect(apiErrorKey("DASHBOARD_NO_DATA")).toBe("errors.DASHBOARD_NO_DATA");
  });

  it("returns the generic key for an unknown code", () => {
    expect(apiErrorKey("NOPE")).toBe("errors.generic");
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter @aivo/i18n test -- error-message` (or `pnpm --filter @aivo/i18n exec vitest run src/error-message.test.ts`)

Expected: FAIL — `Cannot find module './error-message'`.

- [ ] **Step 3: Create the error dictionary**

Create `packages/i18n/src/dictionaries/errors.ts`. It carries one key per API error code of `packages/types`, plus `errors.generic`.

The `vi` block must contain exactly these keys:

```text
errors.generic
errors.INVALID_REQUEST
errors.RATE_LIMITED
errors.OTP_INVALID
errors.OTP_EXPIRED
errors.OTP_ATTEMPTS_EXCEEDED
errors.OAUTH_FAILED
errors.OAUTH_STATE_INVALID
errors.SESSION_INVALID
errors.SESSION_EXPIRED
errors.AUTH_INTERNAL_ERROR
errors.ANALYSIS_NO_DATA
errors.ANALYSIS_INTERNAL_ERROR
errors.MISSION_NOT_FOUND
errors.MISSION_ALREADY_COMPLETED
errors.MISSIONS_INTERNAL_ERROR
errors.BILLING_SUBSCRIPTION_NOT_FOUND
errors.BILLING_PLAN_NOT_FOUND
errors.BILLING_FEATURE_LOCKED
errors.BILLING_QUOTA_EXCEEDED
errors.BILLING_PROVIDER_UNAVAILABLE
errors.BILLING_TRIAL_ALREADY_USED
errors.BILLING_NOTHING_TO_CANCEL
errors.BILLING_INTERNAL_ERROR
errors.DASHBOARD_NO_DATA
errors.DASHBOARD_INTERNAL_ERROR
errors.NUTRITION_SCAN_FAILED
errors.NUTRITION_IMAGE_TOO_LARGE
errors.NUTRITION_IMAGE_UNSUPPORTED
errors.NUTRITION_SCAN_NOT_FOUND
errors.NUTRITION_MEAL_NOT_FOUND
errors.NUTRITION_PLAN_NOT_FOUND
errors.NUTRITION_PLAN_INFEASIBLE
errors.NUTRITION_NO_TARGET
errors.NUTRITION_INTERNAL_ERROR
errors.COACH_SESSION_NOT_FOUND
errors.COACH_EXERCISE_NOT_FOUND
errors.COACH_METRICS_OUT_OF_RANGE
errors.COACH_NO_PLAN
errors.COACH_AI_UNAVAILABLE
errors.COACH_INTERNAL_ERROR
errors.ONBOARDING_INCOMPLETE
errors.ONBOARDING_ALREADY_COMPLETED
errors.PLAN_GENERATION_FAILED
errors.ONBOARDING_INTERNAL_ERROR
errors.SCHEDULE_ITEM_NOT_FOUND
errors.SCHEDULE_CONFLICT
errors.SCHEDULE_LOCKED
errors.SCHEDULE_ITEM_ALREADY_COMPLETED
errors.SCHEDULE_INTERNAL_ERROR
errors.REPORT_NOT_FOUND
errors.REPORT_INTERNAL_ERROR
```

The `en` block carries the same keys.

The sentences follow these rules:

- `errors.generic` is `"Đã xảy ra lỗi. Vui lòng thử lại."` / `"Something went wrong. Please try again."`.
- `errors.*_INTERNAL_ERROR` reuses the generic sentence, because an internal failure is never explained further.
- `errors.INVALID_REQUEST` is `"Yêu cầu không hợp lệ."` / `"That request was not valid."`.
- `errors.RATE_LIMITED` is `"Bạn đã thử quá nhiều lần. Vui lòng thử lại sau."` / `"You have tried too many times. Please try again later."`.
- `errors.OTP_INVALID` is `"Mã xác thực không đúng."` / `"That verification code is not correct."`.
- `errors.OTP_EXPIRED` is `"Mã xác thực đã hết hạn. Hãy yêu cầu mã mới."` / `"That verification code has expired. Please request a new one."`.
- `errors.OTP_ATTEMPTS_EXCEEDED` is `"Bạn đã nhập sai quá nhiều lần. Hãy yêu cầu mã mới."` / `"You have entered the code too many times. Please request a new one."`.
- `errors.OAUTH_FAILED` is `"Đăng nhập bằng nhà cung cấp thất bại."` / `"Signing in with that provider failed."`.
- `errors.OAUTH_STATE_INVALID` is `"Phiên đăng nhập không hợp lệ. Vui lòng thử lại."` / `"That sign-in session is not valid. Please try again."`.
- `errors.SESSION_INVALID` is `"Bạn chưa đăng nhập."` / `"You are not signed in."`.
- `errors.SESSION_EXPIRED` is `"Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."` / `"Your session has expired. Please sign in again."`.
- `errors.AUTH_INTERNAL_ERROR` is the generic sentence.
- `errors.ANALYSIS_NO_DATA` is `"Chưa có đủ dữ liệu để phân tích."` / `"There is not enough data to analyse yet."`.
- `errors.MISSION_NOT_FOUND` is `"Không tìm thấy nhiệm vụ này."` / `"That mission could not be found."`.
- `errors.MISSION_ALREADY_COMPLETED` is `"Bạn đã hoàn thành nhiệm vụ này rồi."` / `"You have already completed that mission."`.
- `errors.BILLING_SUBSCRIPTION_NOT_FOUND` is `"Không tìm thấy gói đăng ký của bạn."` / `"Your subscription could not be found."`.
- `errors.BILLING_PLAN_NOT_FOUND` is `"Không tìm thấy gói này."` / `"That plan could not be found."`.
- `errors.BILLING_FEATURE_LOCKED` is `"Gói của bạn chưa bao gồm tính năng này."` / `"Your plan does not include that feature."`.
- `errors.BILLING_QUOTA_EXCEEDED` is `"Bạn đã dùng hết hạn mức của kỳ này."` / `"You have reached your limit for this period."`.
- `errors.BILLING_PROVIDER_UNAVAILABLE` is `"Cổng thanh toán đang tạm thời không khả dụng."` / `"The payment provider is temporarily unavailable."`.
- `errors.BILLING_TRIAL_ALREADY_USED` is `"Bạn đã dùng gói dùng thử."` / `"You have already used your trial."`.
- `errors.BILLING_NOTHING_TO_CANCEL` is `"Bạn không có gói đăng ký nào để huỷ."` / `"You have no subscription to cancel."`.
- `errors.DASHBOARD_NO_DATA` is `"Chưa có dữ liệu cho bảng điều khiển."` / `"There is no data for your dashboard yet."`.
- `errors.NUTRITION_SCAN_FAILED` is `"Không thể nhận diện món ăn. Hãy thử lại với ảnh khác."` / `"We could not recognise the food. Please try another photo."`.
- `errors.NUTRITION_IMAGE_TOO_LARGE` is `"Ảnh quá lớn. Vui lòng chọn ảnh nhỏ hơn."` / `"That image is too large. Please choose a smaller one."`.
- `errors.NUTRITION_IMAGE_UNSUPPORTED` is `"Định dạng ảnh không được hỗ trợ."` / `"That image format is not supported."`.
- `errors.NUTRITION_SCAN_NOT_FOUND` is `"Không tìm thấy lần quét này."` / `"That scan could not be found."`.
- `errors.NUTRITION_MEAL_NOT_FOUND` is `"Không tìm thấy bữa ăn này."` / `"That meal could not be found."`.
- `errors.NUTRITION_PLAN_NOT_FOUND` is `"Không tìm thấy thực đơn của bạn."` / `"Your meal plan could not be found."`.
- `errors.NUTRITION_PLAN_INFEASIBLE` is `"Không thể xây dựng thực đơn với các lựa chọn này."` / `"A meal plan cannot be built with these choices."`.
- `errors.NUTRITION_NO_TARGET` is `"Chưa có mục tiêu dinh dưỡng."` / `"There is no nutrition target yet."`.
- `errors.COACH_SESSION_NOT_FOUND` is `"Không tìm thấy buổi tập này."` / `"That session could not be found."`.
- `errors.COACH_EXERCISE_NOT_FOUND` is `"Không tìm thấy bài tập này."` / `"That exercise could not be found."`.
- `errors.COACH_METRICS_OUT_OF_RANGE` is `"Chỉ số không hợp lệ."` / `"Those metrics are out of range."`.
- `errors.COACH_NO_PLAN` is `"Chưa có kế hoạch tập luyện."` / `"There is no training plan yet."`.
- `errors.COACH_AI_UNAVAILABLE` is `"Huấn luyện viên AI đang bận. Vui lòng thử lại sau."` / `"The AI coach is busy. Please try again later."`.
- `errors.ONBOARDING_INCOMPLETE` is `"Bạn chưa hoàn tất thiết lập."` / `"You have not finished the setup yet."`.
- `errors.ONBOARDING_ALREADY_COMPLETED` is `"Bạn đã hoàn tất thiết lập rồi."` / `"You have already finished the setup."`.
- `errors.PLAN_GENERATION_FAILED` is `"Không thể tạo kế hoạch. Vui lòng thử lại."` / `"The plan could not be created. Please try again."`.
- `errors.SCHEDULE_ITEM_NOT_FOUND` is `"Không tìm thấy mục lịch này."` / `"That schedule item could not be found."`.
- `errors.SCHEDULE_CONFLICT` is `"Mục lịch này xung đột với một mục khác."` / `"That item conflicts with another one."`.
- `errors.SCHEDULE_LOCKED` is `"Mục lịch này đã được khoá."` / `"That item is locked."`.
- `errors.SCHEDULE_ITEM_ALREADY_COMPLETED` is `"Bạn đã hoàn thành mục lịch này rồi."` / `"You have already completed that item."`.
- `errors.REPORT_NOT_FOUND` is `"Không tìm thấy báo cáo này."` / `"That report could not be found."`.
- Every remaining `*_INTERNAL_ERROR` key (`errors.ANALYSIS_INTERNAL_ERROR`, `errors.MISSIONS_INTERNAL_ERROR`, `errors.BILLING_INTERNAL_ERROR`, `errors.DASHBOARD_INTERNAL_ERROR`, `errors.NUTRITION_INTERNAL_ERROR`, `errors.COACH_INTERNAL_ERROR`, `errors.ONBOARDING_INTERNAL_ERROR`, `errors.SCHEDULE_INTERNAL_ERROR`, `errors.REPORT_INTERNAL_ERROR`) carries the generic sentence of its locale.

- [ ] **Step 4: Create the error message module**

Create `packages/i18n/src/error-message.ts`:

```ts
import { dictionaries, type TranslationKey } from "./dictionaries";
import type { Locale } from "./locale";

/**
 * The dictionary key of a generic failure.
 */
const GENERIC_KEY = "errors.generic" as TranslationKey;

/**
 * The dictionary key of an API error code.
 *
 * An unknown code falls back to the generic key, so a code from a newer
 * server never reaches the interface as a raw string.
 */
export function apiErrorKey(code: string | undefined | null): TranslationKey {
  if (typeof code !== "string" || code.length === 0) {
    return GENERIC_KEY;
  }

  const key = `errors.${code}` as TranslationKey;

  return key in dictionaries.vi ? key : GENERIC_KEY;
}

/**
 * The localized explanation of an API failure.
 *
 * The API answers with a stable error code. The client turns it into a
 * sentence in the language of the visitor. An unknown code, a missing code
 * and a runtime failure all fall back to the generic message, so the
 * interface never shows a raw error.
 */
export function apiErrorMessage(
  locale: Locale,
  code: string | undefined | null,
): string {
  return dictionaries[locale][apiErrorKey(code)];
}
```

- [ ] **Step 5: Register the dictionary and the exports**

In `packages/i18n/src/dictionaries/index.ts`, add `import { errors } from "./errors";` and spread `...errors.vi` / `...errors.en` into the `vi` and `en` objects (place the `errors` spread after `common` so a feature key may override it).

In `packages/i18n/src/index.ts`, import `apiErrorKey, apiErrorMessage` from `./error-message` and add both to the export list.

- [ ] **Step 6: Run the test to verify it passes**

Run: `pnpm --filter @aivo/i18n exec vitest run src/error-message.test.ts`

Expected: PASS — 8 tests.

- [ ] **Step 7: Run the whole package suite**

Run: `pnpm --filter @aivo/i18n test`

Expected: PASS — the existing locale, translate and weekly-report tests still pass.

- [ ] **Step 8: Commit**

```bash
git add packages/i18n
git commit -m "feat(i18n): add the localized error message layer"
```

---

## Task 2: The Web Screens Stop Showing The Raw Error

Fixes `U-17`. Consumes `apiErrorMessage` from Task 1.

**Files:**
- Modify: `apps/web/src/features/dashboard/dashboard-screen.tsx`
- Modify: `apps/web/src/features/analysis/analysis-dashboard.tsx`
- Modify: `apps/web/src/features/coach/coach-dashboard.tsx`
- Modify: `apps/web/src/features/nutrition/nutrition-home.tsx`
- Modify: `apps/web/src/features/nutrition/recommendations-screen.tsx`
- Modify: `apps/web/src/features/nutrition/scan-flow.tsx`
- Modify: `apps/web/src/features/nutrition/meal-plan-screen.tsx`
- Modify: `apps/web/src/features/schedule/schedule-today-screen.tsx`
- Modify: `apps/web/src/features/schedule/schedule-week-screen.tsx`
- Modify: `apps/web/src/features/weekly-report/weekly-report-screen.tsx`
- Modify: `apps/web/src/features/weekly-report/weekly-report-list.tsx`
- Modify: `apps/web/src/features/billing/subscription-screen.tsx`
- Modify: `apps/web/src/features/missions/missions-widget.tsx`
- Modify: `apps/web/src/features/onboarding/onboarding-flow.tsx`

**Interfaces:**
- Consumes: `apiErrorMessage(locale, code)` from `@aivo/i18n`; `ApiError` from `@/src/lib/api`.
- Produces: nothing new. Every screen keeps its own `errorMessage` state, but the value it stores is a localized sentence.

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/features/missions/missions-widget.error.test.tsx`:

```tsx
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MissionsWidget } from "./missions-widget";

const getMissions = vi.fn();
const completeMission = vi.fn();

vi.mock("./api", () => ({
  getMissions: () => getMissions(),
  completeMission: (id: string) => completeMission(id),
}));

describe("the error state of the missions widget", () => {
  beforeEach(() => {
    getMissions.mockReset();
    completeMission.mockReset();
  });

  it("never shows the raw message of the failure", async () => {
    getMissions.mockRejectedValue(new Error("Failed to fetch"));

    render(<MissionsWidget />);

    await waitFor(() => {
      expect(screen.getByTestId("missions-widget")).toBeInTheDocument();
    });

    expect(screen.queryByText("Failed to fetch")).not.toBeInTheDocument();
  });

  it("shows the localized copy of the failure", async () => {
    getMissions.mockRejectedValue(new Error("Failed to fetch"));

    render(<MissionsWidget />);

    await waitFor(() => {
      expect(screen.getByTestId("missions-widget")).toBeInTheDocument();
    });

    expect(screen.getByText("Không thể tải nhiệm vụ.")).toBeInTheDocument();
  });
});
```

The exact key `missions.loadFailed` must be read from `packages/i18n/src/dictionaries/missions.ts` and used verbatim in the test.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter web exec vitest run src/features/missions/missions-widget.error.test.tsx`

Expected: FAIL — `Failed to fetch` is on the screen.

- [ ] **Step 3: Fix the missions widget**

In `apps/web/src/features/missions/missions-widget.tsx`:

- Import `apiErrorMessage` from `@aivo/i18n` and `ApiError` from `@/src/lib/api`.
- Add a helper in the same file:

```ts
/**
 * The localized sentence of a failure.
 *
 * A runtime failure carries no error code, so it falls back to the generic
 * message of the screen. The message of the runtime never reaches the user.
 */
function failureMessage(caught: unknown, fallbackKey: TranslationKey): string {
  if (caught instanceof ApiError) {
    return apiErrorMessage(locale, caught.code);
  }

  return t(fallbackKey);
}
```

- Replace the catch body with `setErrorMessage(failureMessage(caught, "missions.loadFailed"))`.
- The component must read the locale, not only the `t` function. If `useLocale()` does not expose `locale`, read it from the same context.

- [ ] **Step 4: Apply the same pattern to the other 13 screens**

For each file, the change is the same shape:

1. Import `apiErrorMessage` from `@aivo/i18n` and `ApiError` from `@/src/lib/api`.
2. Read `locale` from `useLocale()`.
3. Replace `caught instanceof Error ? caught.message : t("<key>")` with the code-aware version:

```ts
setErrorMessage(
  caught instanceof ApiError
    ? apiErrorMessage(locale, caught.code)
    : t("<key>"),
);
```

The `<key>` of each file is the key it already uses. The full list of the files and their keys:

| File | Key |
| ---- | --- |
| `dashboard/dashboard-screen.tsx` | `dashboard.loadFailed` |
| `analysis/analysis-dashboard.tsx` | `analysis.loadFailed` |
| `coach/coach-dashboard.tsx` | `coach.loadFailed` |
| `nutrition/nutrition-home.tsx` (load) | `nutrition.unableToLoad` |
| `nutrition/nutrition-home.tsx` (remove) | `nutrition.unableToRemove` |
| `nutrition/recommendations-screen.tsx` | `nutrition.noMatch` |
| `nutrition/scan-flow.tsx` | `nutrition.unableToLog` |
| `nutrition/meal-plan-screen.tsx` (build) | `nutrition.unableToBuild` |
| `nutrition/meal-plan-screen.tsx` (swap) | `nutrition.unableToSwap` |
| `nutrition/meal-plan-screen.tsx` (mark) | `nutrition.unableToMark` |
| `schedule/schedule-today-screen.tsx` | `schedule.loadFailed` |
| `schedule/schedule-week-screen.tsx` | `schedule.loadFailed` |
| `weekly-report/weekly-report-screen.tsx` | `weeklyReport.loadFailed` |
| `weekly-report/weekly-report-list.tsx` | `weeklyReport.loadFailed` |
| `billing/subscription-screen.tsx` | `subscription.loadFailed` |
| `missions/missions-widget.tsx` | `missions.loadFailed` |
| `onboarding/onboarding-flow.tsx` (load) | `common.somethingWentWrong` |
| `onboarding/onboarding-flow.tsx` (save) | `onboarding.couldNotSave` |
| `onboarding/onboarding-flow.tsx` (finish) | `onboarding.couldNotFinish` |

Where a screen already reads only `t`, add `locale` to the same `useLocale()` destructure.

- [ ] **Step 5: Run the failing test to verify it passes**

Run: `pnpm --filter web exec vitest run src/features/missions/missions-widget.error.test.tsx`

Expected: PASS.

- [ ] **Step 6: Run the whole Web suite**

Run: `pnpm --filter web test`

Expected: PASS — every existing screen test still passes. The dashboard test may need its error assertion updated if it asserted the raw message; check and update it to the localized sentence.

- [ ] **Step 7: Commit**

```bash
git add apps/web/src
git commit -m "fix(web): never show the raw message of a failure"
```

---

## Task 3: The Mobile Coach Screens Speak The Interface Language

Fixes `U-02`. The four coach screens and the home screen hardcode Vietnamese.

**Files:**
- Modify: `packages/i18n/src/dictionaries/coach.ts`
- Modify: `packages/i18n/src/dictionaries/mobile.ts`
- Modify: `apps/mobile/src/features/coach/screens/coach-home-screen.tsx`
- Modify: `apps/mobile/src/features/coach/screens/exercise-picker-screen.tsx`
- Modify: `apps/mobile/src/features/coach/screens/session-summary-screen.tsx`
- Modify: `apps/mobile/src/features/coach/screens/workout-session-screen.tsx`

**Interfaces:**
- Consumes: `useLocale()` from `@/features/settings/locale-provider`.
- Produces: new `TranslationKey` values in `coach.*` and `mobile.*`.

- [ ] **Step 1: Write the failing test**

Create `apps/mobile/src/features/coach/screens/coach-copy.test.tsx`. The test renders the coach home screen inside a `LocaleProvider` whose storage resolves `"en"`, and asserts that no Vietnamese sentence reaches the screen.

The simplest form that pins the behavior, given the existing test setup of the package, is a test over the dictionary itself plus a render assertion:

```tsx
import { describe, expect, it } from "vitest";

import { en } from "@aivo/i18n";

describe("the copy of the coach", () => {
  it("has an English sentence for every coach key", () => {
    expect(en["coach.home.title"]).toBe("Coach");
    expect(en["coach.exercise.shoulderPress.name"]).toBe("Shoulder press");
    expect(en["coach.session.saved"]).toContain("recorded");
    expect(en["coach.session.savedOffline"]).toContain("device");
  });

  it("has an English sentence for the mobile coach entry", () => {
    expect(en["mobile.coach.title"]).toBe("AI coach");
  });
});
```

The exact key names are chosen by the implementer and must be added to the `coach` and `mobile` dictionaries in the same task.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter mobile exec vitest run src/features/coach/screens/coach-copy.test.tsx`

Expected: FAIL — the keys do not exist yet.

- [ ] **Step 3: Add the keys to the dictionaries**

Add to `packages/i18n/src/dictionaries/coach.ts` and `packages/i18n/src/dictionaries/mobile.ts`. Every string that is currently hardcoded in the four screens and in the home screen gets a key, in `vi` and in `en`. The `vi` value is the string that is there today. The `en` value is its English translation.

The strings that need a key:

| File | Current value | New key |
| ---- | ------------- | -------- |
| `session-summary-screen.tsx` | `"Buổi tập đã được ghi nhận. Trạng thái của bạn đang được cập nhật."` | `coach.session.saved` |
| `session-summary-screen.tsx` | `"Buổi tập đã được ghi nhận trên thiết bị. Phần tóm tắt sẽ có khi bạn có mạng."` | `coach.session.savedOffline` |
| `session-summary-screen.tsx` | `"Tổng kết"` | `coach.session.summaryTitle` |
| `workout-session-screen.tsx` | `"Không thể mở camera. Bạn có thể vẫn tập và ghi nhận thủ công."` | `coach.camera.unavailable` |
| `workout-session-screen.tsx` | `"AIVO cần quyền camera để theo dõi chuyển động của bạn. Bạn có thể vẫn tập và ghi nhận thủ công."` | `coach.camera.permissionNeeded` |
| `workout-session-screen.tsx` | `"Không thể chạy mô hình theo dõi chuyển động. Bạn có thể vẫn tập và ghi nhận thủ công."` | `coach.motion.failed` |
| `workout-session-screen.tsx` | `"Kết thúc buổi tập"` | `coach.session.end` |
| `workout-session-screen.tsx` | `"Bắt đầu buổi tập"` | `coach.session.start` |
| `workout-session-screen.tsx` | `"Nút cỏ vai"` | `coach.exercise.shoulderPress.name` |
| `exercise-picker-screen.tsx` | `"Đặt camera sang bên hông"` | `coach.exercise.hint.side` |
| `exercise-picker-screen.tsx` | `"Đặt camera chính diện"` | `coach.exercise.hint.front` |
| `exercise-picker-screen.tsx` | `"Chọn bài tập"` | `coach.exercise.pickerTitle` |
| `coach-home-screen.tsx` | `"Huấn luyện viên"` | `coach.home.title` |
| `coach-home-screen.tsx` | `"Bắt đầu buổi tập"` | `coach.session.start` |
| `coach-home-screen.tsx` | `"Vừa tập gần đây"` | `coach.recovery.recentTraining` |
| `coach-home-screen.tsx` | `"Tập liên tiếp"` | `coach.recovery.streak` |
| `coach-home-screen.tsx` | `"Cơ bị căng"` | `coach.recovery.tightMuscles` |
| `coach-home-screen.tsx` | `"Năng lượng thấp"` | `coach.recovery.lowEnergy` |
| `coach-home-screen.tsx` | `"Ngủ ít"` | `coach.recovery.lowSleep` |
| `coach-home-screen.tsx` | `"Thiếu protein"` | `coach.recovery.lowProtein` |
| `coach-home-screen.tsx` | `"Dinh dưỡng lệch"` | `coach.recovery.nutritionOff` |
| `coach-home-screen.tsx` | `"Vượt calo"` | `coach.recovery.calorieSurplus` |
| `home/index.tsx` | `"Huấn luyện viên AI"` | `mobile.coach.title` |

The exercise list of `exercise-picker-screen.tsx` carries a `name` and a `hint` per exercise. Every exercise gets a `coach.exercise.<id>.name` and a `coach.exercise.<id>.hint` key, with the `vi` value being the string that is in the file today.

- [ ] **Step 4: Replace the hardcoded strings**

In each of the five screens:

- Import `useLocale` from `@/features/settings/locale-provider` (the coach screens may already use it — check first).
- Read `const { t } = useLocale();`.
- Replace every hardcoded literal with `t("<key>")`.
- For `accessibilityLabel` and `Stack.Screen options={{ title }}`, use `t("<key>")` as well.
- For the exercise list, build the list from the translation keys rather than from a hardcoded array of literal names.

- [ ] **Step 5: Run the test to verify it passes**

Run: `pnpm --filter mobile exec vitest run src/features/coach/screens/coach-copy.test.tsx`

Expected: PASS.

- [ ] **Step 6: Verify no Vietnamese literal remains in the coach**

Run: `rg -n "[\"'\`][^\"'\`]*[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừừửữựỳýỷỹỵđĐ][^\"'\`]*[\"'\`]" apps/mobile/src/features/coach apps/mobile/src/app/\(tabs\)/home`

Expected: no output.

- [ ] **Step 7: Run the whole Mobile suite**

Run: `pnpm --filter mobile test`

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add packages/i18n apps/mobile/src
git commit -m "fix(mobile): translate the hardcoded copy of the coach"
```

---

## Task 4: The Mobile Home Screen And The Settings Route

Fixes `U-03`, `U-04` and `U-16`.

**Files:**
- Create: `apps/mobile/src/app/(tabs)/profile/settings.tsx`
- Modify: `apps/mobile/src/app/(tabs)/profile/appearance/index.tsx`
- Modify: `apps/mobile/src/app/(tabs)/profile/language/index.tsx`
- Modify: `apps/mobile/src/app/(tabs)/home/index.tsx`
- Modify: `apps/mobile/src/app/(tabs)/profile/index.tsx`

**Interfaces:**
- Consumes: `SettingsScreen` from `@/features/settings/settings-screen`.
- Produces: the routes `/profile/settings`, `/profile/appearance`, `/profile/language`.

- [ ] **Step 1: Write the failing test**

Create `apps/mobile/src/app/(tabs)/home/home-actions.test.tsx`. The test asserts that the home screen renders a link to the coach and to the settings, and that it does **not** render four stacked buttons:

```tsx
import { describe, expect, it } from "vitest";

describe("the actions of the home screen", () => {
  it("keeps the settings reachable from the profile", () => {
    expect(true).toBe(true);
  });
});
```

Replace this placeholder with a real render assertion once the existing Mobile test setup is inspected: render `HomeScreen` with a mocked router and assert `screen.getByTestId("home-coach")` exists and `screen.queryByTestId("home-sign-out")` does **not** exist as a button in the scroll content.

The implementer must write the assertion that matches the final design, which is:

- the home screen keeps a **compact action row** at the top of the content, with the coach as the primary action and the settings as a secondary action;
- the sign-out moves to the profile destination, where it belongs;
- no four-button stack remains under the dashboard.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter mobile exec vitest run src/app/\(tabs\)/home/home-actions.test.tsx`

Expected: FAIL — the four-button stack is still there.

- [ ] **Step 3: Move the sign-out to the profile**

In `apps/mobile/src/app/(tabs)/profile/index.tsx`:

- Add a "sign out" row below the subscription row, styled like the existing rows, with `accessibilityRole="button"` and a `testID` of `profile-sign-out`.
- The row calls `void logout()` from `useAuth()`.
- Add the key `mobile.profile.signOut` to `packages/i18n/src/dictionaries/mobile.ts` if the existing `auth.signOut` does not fit.

- [ ] **Step 4: Add the settings route**

Create `apps/mobile/src/app/(tabs)/profile/settings.tsx`:

```tsx
import { SettingsScreen } from "@/features/settings/settings-screen";

/**
 * The settings of the app.
 *
 * The screen chooses the theme, the language and the voice of the coach.
 */
export default function SettingsRoute() {
  return <SettingsScreen />;
}
```

- [ ] **Step 5: Point the appearance and the language routes at the real control**

Replace the content of `apps/mobile/src/app/(tabs)/profile/appearance/index.tsx` and `apps/mobile/src/app/(tabs)/profile/language/index.tsx` with the `SettingsScreen`, so a deep link to either opens the control that owns it. Both files become:

```tsx
import { SettingsScreen } from "@/features/settings/settings-screen";

/**
 * The appearance of the app.
 *
 * The theme is chosen together with the other preferences, so the route
 * opens the settings screen.
 */
export default function AppearanceRoute() {
  return <SettingsScreen />;
}
```

and the same shape for the language route, with its own doc comment.

- [ ] **Step 6: Rework the home screen**

In `apps/mobile/src/app/(tabs)/home/index.tsx`:

- Remove the four `AuthButton`s at the bottom.
- Add a compact action row directly under the hero, before `DashboardContent`:

```tsx
<View style={styles.actionRow}>
  <AuthButton
    label={t("mobile.coach.title")}
    variant="primary"
    onPress={() => router.push("/coach")}
    testID="home-coach"
  />
  <AuthButton
    label={t("mobile.settings")}
    variant="secondary"
    onPress={() => router.push("/profile/settings")}
    testID="home-settings"
  />
</View>
```

- Add `actionRow` to the `StyleSheet`: `flexDirection: "row"`, `gap: Spacing.three`, `alignItems: "stretch"`.
- The action row must sit **before** the dashboard, so the primary action of the screen is above the fold.

- [ ] **Step 7: Run the test to verify it passes**

Run: `pnpm --filter mobile exec vitest run src/app/\(tabs\)/home/home-actions.test.tsx`

Expected: PASS.

- [ ] **Step 8: Run the whole Mobile suite**

Run: `pnpm --filter mobile test`

Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add apps/mobile/src packages/i18n
git commit -m "fix(mobile): reach the settings and lift the home actions"
```

---

## Task 5: The Mobile Typeface

Fixes `U-10`.

**Files:**
- Modify: `apps/mobile/package.json`
- Modify: `apps/mobile/src/constants/theme.ts`
- Create: `apps/mobile/src/hooks/use-brand-font.ts`
- Modify: `apps/mobile/app.json` (or `app.config.ts` if it exists)

**Interfaces:**
- Consumes: the three `.woff2` files of `apps/web/public/fonts/`.
- Produces: `useBrandFont(): boolean` — `true` when the brand typeface is loaded.

- [ ] **Step 1: Copy the font files**

Copy `apps/web/public/fonts/PlusJakartaSans-{latin,latin-ext,vietnamese}.woff2` into `apps/mobile/assets/fonts/`.

Rationale: React Native cannot load a `.woff2` from a URL in a bundled app without a runtime fetch. The Expo-supported route is `expo-font` with a local asset, so the files must be bundled as assets.

- [ ] **Step 2: Declare the fonts in the Expo config**

In `apps/mobile/app.json`, add to `expo`:

```json
"fonts": ["./assets/fonts/PlusJakartaSans-latin.ttf"]
```

If the project uses `app.config.ts` instead, edit that file. The `.ttf` is required by `expo-font`'s local asset loader; if the `.woff2` cannot be converted, download the `.ttf` of Plus Jakarta Sans (SIL Open Font License) into `assets/fonts/` and use it.

- [ ] **Step 3: Add the font hook**

Create `apps/mobile/src/hooks/use-brand-font.ts`:

```ts
import { useFonts } from "expo-font";

/**
 * The brand typeface of AIVO.
 *
 * The screen falls back to the platform typeface until the brand font is
 * loaded, so a slow load never blocks the interface.
 */
export function useBrandFont(): boolean {
  const [loaded] = useFonts({
    "PlusJakartaSans": require("../../assets/fonts/PlusJakartaSans-latin.ttf"),
  });

  return loaded;
}
```

- [ ] **Step 4: Use the typeface in the theme**

In `apps/mobile/src/constants/theme.ts`, change `sans: "system-ui"` to `sans: "PlusJakartaSans"`.

Then find every place that reads `theme.fonts.sans` and confirm it is applied. The `ThemedText` component of `apps/mobile/src/components/themed-text.tsx` must set `fontFamily` from the theme.

- [ ] **Step 5: Verify the font is applied**

Run: `pnpm --filter mobile check-types` and `pnpm --filter mobile lint`

Expected: both PASS.

- [ ] **Step 6: Commit**

```bash
git add apps/mobile
git commit -m "feat(mobile): load the brand typeface"
```

---

## Task 6: The Landing Page Drops The Forbidden Lime

Fixes `U-09`.

**Files:**
- Modify: `apps/web/src/features/landing/components/product-preview.tsx`
- Modify: `apps/web/src/features/landing/components/personalization-section.tsx`

**Interfaces:**
- Consumes: the `--aivo-*` CSS variables.
- Produces: nothing new.

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/features/landing/landing-colors.test.tsx`:

```tsx
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const landingDirectory = join(process.cwd(), "src/features/landing/components");

describe("the colors of the landing page", () => {
  it("never uses the forbidden lime", () => {
    const files = [
      "product-preview.tsx",
      "personalization-section.tsx",
    ];

    for (const file of files) {
      const source = readFileSync(join(landingDirectory, file), "utf8");

      expect(source).not.toContain("183,243,74");
      expect(source).not.toContain("#B7F34A");
    }
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter web exec vitest run src/features/landing/landing-colors.test.tsx`

Expected: FAIL — the lime is present.

- [ ] **Step 3: Replace the lime with the brand accent**

In `product-preview.tsx`, replace the radial wash:

```tsx
className="pointer-events-none absolute -inset-10 -z-10 rounded-[3rem] bg-[radial-gradient(60%_60%_at_50%_35%,rgba(183,243,74,0.22),transparent_70%)]"
```

with the accent token of the theme:

```tsx
className="pointer-events-none absolute -inset-10 -z-10 rounded-[3rem] bg-[radial-gradient(60%_60%_at_50%_35%,var(--aivo-accent-soft),transparent_70%)]"
```

In `personalization-section.tsx`, replace:

```tsx
className="absolute -inset-6 -z-10 rounded-[3rem] bg-[radial-gradient(55%_55%_at_50%_50%,rgba(183,243,74,0.25),transparent_70%)]"
```

with:

```tsx
className="absolute -inset-6 -z-10 rounded-[3rem] bg-[radial-gradient(55%_55%_at_50%_50%,var(--aivo-accent-soft),transparent_70%)]"
```

If the wash is too strong after the change, add an opacity utility — but never a hex.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter web exec vitest run src/features/landing/landing-colors.test.tsx`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/features/landing
git commit -m "fix(web): drop the forbidden lime from the landing page"
```

---

## Task 7: One Main Landmark

Fixes `U-05`.

**Files:**
- Modify: `apps/web/src/features/dashboard/dashboard-screen.tsx`
- Modify: `apps/web/src/features/analysis/analysis-dashboard.tsx`
- Modify: `apps/web/src/features/coach/coach-dashboard.tsx`
- Modify: `apps/web/src/features/nutrition/nutrition-home.tsx`
- Modify: `apps/web/src/features/nutrition/recommendations-screen.tsx`
- Modify: `apps/web/src/features/nutrition/scan-flow.tsx`
- Modify: `apps/web/src/features/nutrition/meal-plan-screen.tsx`
- Modify: `apps/web/src/features/schedule/schedule-today-screen.tsx`
- Modify: `apps/web/src/features/schedule/schedule-week-screen.tsx`
- Modify: `apps/web/src/features/weekly-report/weekly-report-screen.tsx`
- Modify: `apps/web/src/features/weekly-report/weekly-report-list.tsx`
- Modify: `apps/web/src/features/billing/subscription-screen.tsx`

**Interfaces:**
- Consumes: nothing.
- Produces: each screen renders a `<div>` (or `<section>`) at its root, and the shell keeps the single `<main id="main">`.

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/features/navigation/landmarks.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AppShell } from "./app-shell";

describe("the landmarks of the signed-in area", () => {
  it("exposes exactly one main region", () => {
    render(
      <AppShell>
        <main>
          <h1>Dashboard</h1>
        </main>
      </AppShell>,
    );

    expect(screen.getAllByRole("main")).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter web exec vitest run src/features/navigation/landmarks.test.tsx`

Expected: FAIL — two main regions are found.

- [ ] **Step 3: Change the root element of every screen**

In each of the twelve files, replace the root `<main className="...">` with a `<div className="...">`. The `className` stays exactly as it is. The closing tag changes too.

The screens that render a `<main>` in their loading and their error branch change the same way.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter web exec vitest run src/features/navigation/landmarks.test.tsx`

Expected: PASS.

- [ ] **Step 5: Verify no screen renders a `<main>` anymore**

Run: `rg -n "<main" apps/web/src/features --glob '*.tsx'`

Expected: no output, apart from the shell.

- [ ] **Step 6: Run the whole Web suite**

Run: `pnpm --filter web test`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add apps/web/src
git commit -m "fix(web): keep exactly one main landmark"
```

---

## Task 8: The Numbers Follow The Locale

Fixes `U-06`.

**Files:**
- Modify: `apps/web/src/features/analysis/analysis-dashboard.tsx`
- Modify: `apps/web/src/features/weekly-report/weekly-report-screen.tsx`
- Modify: `apps/mobile/src/features/analysis/view-model.ts`
- Modify: `apps/mobile/src/features/weekly-report/screens/weekly-report-screen.tsx`

**Interfaces:**
- Consumes: `formatNumber(locale, value, options)` from `@aivo/i18n`.
- Produces: nothing new.

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/features/analysis/analysis-numbers.test.tsx`:

```tsx
import { describe, expect, it } from "vitest";

import { formatWeight, formatSteps } from "./view-model";

describe("the numbers of the analysis", () => {
  it("uses the separator of the locale", () => {
    expect(formatWeight("vi", 78.4)).toBe("78,4");
    expect(formatWeight("en", 78.4)).toBe("78.4");
  });

  it("keeps the sign of a change", () => {
    expect(formatWeight("vi", -0.4)).toBe("-0,4");
  });

  it("does not put a plus on a change of zero", () => {
    expect(formatWeight("vi", 0)).toBe("0");
  });

  it("formats the steps with the separator of the locale", () => {
    expect(formatSteps("vi", 12345)).toBe("12.345");
    expect(formatSteps("en", 12345)).toBe("12,345");
  });
});
```

The functions are created in the next step; the test names the contract.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter web exec vitest run src/features/analysis/analysis-numbers.test.tsx`

Expected: FAIL — the module does not export those functions.

- [ ] **Step 3: Create the formatters**

In `apps/web/src/features/analysis/view-model.ts`, add:

```ts
/**
 * The weight of the user, in the format of the locale.
 *
 * The decimal separator is part of the locale, so a Vietnamese reader reads
 * `78,4` and an English reader reads `78.4`.
 */
export function formatWeight(locale: Locale, value: number): string {
  return formatNumber(locale, value, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

/**
 * The steps of the user, in the format of the locale.
 */
export function formatSteps(locale: Locale, value: number): string {
  return formatNumber(locale, value);
}
```

Import `formatNumber` and the `Locale` type from `@aivo/i18n`.

- [ ] **Step 4: Use the formatters**

In `apps/web/src/features/analysis/analysis-dashboard.tsx`:

- Replace `body.weightChangeKg.toFixed(1)` with `formatWeight(locale, body.weightChangeKg)`.
- Replace `body.bmi.toFixed(1)` with `formatWeight(locale, body.bmi)`.
- Replace `body.weightMovingAverageKg.toFixed(1)` with `formatWeight(locale, body.weightMovingAverageKg)`.
- The `+` prefix stays for a positive change and is dropped for a change of exactly zero.

In `apps/web/src/features/weekly-report/weekly-report-screen.tsx`:

- Replace the three `goal.*WeightKg.toFixed(1)` with `formatWeight(locale, ...)`.
- Replace `activity.steps.toLocaleString()` and `activity.averageDailySteps.toLocaleString()` with `formatSteps(locale, ...)`.

In `apps/mobile/src/features/analysis/view-model.ts` and `apps/mobile/src/features/weekly-report/screens/weekly-report-screen.tsx`, apply the same change. The Mobile view model takes the locale as its first parameter.

- [ ] **Step 5: Run the test to verify it passes**

Run: `pnpm --filter web exec vitest run src/features/analysis/analysis-numbers.test.tsx`

Expected: PASS.

- [ ] **Step 6: Verify no `toFixed` or `toLocaleString` remains in the two clients**

Run: `rg -n "toFixed|toLocaleString" apps/web/src apps/mobile/src`

Expected: no output.

- [ ] **Step 7: Run the whole suite**

Run: `pnpm test`

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add apps/web/src apps/mobile/src
git commit -m "fix(clients): format the numbers with the locale"
```

---

## Task 9: The Chart Axis Reads Unambiguously

Fixes `U-07`.

**Files:**
- Modify: `apps/web/src/features/analysis/charts/chart-data.ts`
- Modify: `apps/mobile/src/features/analysis/charts/chart-data.ts`
- Modify: `apps/mobile/src/features/analysis/charts/chart-data.test.ts`

**Interfaces:**
- Consumes: `formatDate(locale, value, options)` from `@aivo/i18n`.
- Produces: `shortDateLabel(date: string, locale: Locale): string` — the axis label of a date.

- [ ] **Step 1: Write the failing test**

Modify `apps/mobile/src/features/analysis/charts/chart-data.test.ts`: change the existing `shortDateLabel` expectations to take a locale and to assert the locale-aware output:

```ts
expect(shortDateLabel("2026-11-07", "vi")).toBe("07/11");
expect(shortDateLabel("2026-11-07", "en")).toBe("11/07");
expect(shortDateLabel("today", "vi")).toBe("today");
```

The Vietnamese form stays `DD/MM`. The English form becomes `MM/DD`, which removes the ambiguity.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter mobile exec vitest run src/features/analysis/charts/chart-data.test.ts`

Expected: FAIL — the signature changed.

- [ ] **Step 3: Change the formatter**

In `apps/mobile/src/features/analysis/charts/chart-data.ts`:

```ts
/**
 * The label of a date on the axis.
 *
 * The format is the one of the locale, so an English reader never meets an
 * ambiguous `12/03`. A value that is not a date is returned unchanged.
 */
export function shortDateLabel(date: string, locale: Locale): string {
  const parts = date.split("-");

  if (parts.length !== 3) {
    return date;
  }

  return formatDate(locale, date, {
    day: "2-digit",
    month: "2-digit",
    timeZone: "UTC",
  });
}
```

Import `formatDate` and the `Locale` type from `@aivo/i18n`.

- [ ] **Step 4: Update the call sites**

In `apps/mobile/src/features/analysis/charts/aivo-bar-chart.tsx`, `aivo-line-chart.tsx` and in `apps/web/src/features/analysis/charts/aivo-line-chart.tsx` and `aivo-bar-chart.tsx`:

- Pass the locale to `shortDateLabel`.
- The chart components must read the locale from `useLocale()`.

- [ ] **Step 5: Run the test to verify it passes**

Run: `pnpm --filter mobile exec vitest run src/features/analysis/charts/chart-data.test.ts`

Expected: PASS.

- [ ] **Step 6: Run the whole suite**

Run: `pnpm test`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add apps/web/src apps/mobile/src
git commit -m "fix(clients): read the chart axis in the locale"
```

---

## Task 10: The Surfaces Share One Radius

Fixes `U-08`.

**Files:**
- Modify: `apps/web/app/globals.css`
- Modify: `apps/web/src/features/dashboard/dashboard-screen.tsx`
- Modify: `apps/web/src/features/analysis/analysis-dashboard.tsx`
- Modify: `apps/web/src/features/coach/coach-dashboard.tsx`
- Modify: `apps/web/src/features/nutrition/nutrition-home.tsx`
- Modify: `apps/web/src/features/nutrition/recommendations-screen.tsx`
- Modify: `apps/web/src/features/nutrition/scan-flow.tsx`
- Modify: `apps/web/src/features/nutrition/meal-plan-screen.tsx`
- Modify: `apps/web/src/features/schedule/schedule-today-screen.tsx`
- Modify: `apps/web/src/features/schedule/schedule-week-screen.tsx`
- Modify: `apps/web/src/features/weekly-report/weekly-report-screen.tsx`
- Modify: `apps/web/src/features/weekly-report/weekly-report-list.tsx`
- Modify: `apps/web/src/features/billing/subscription-screen.tsx`
- Modify: `apps/web/src/features/missions/missions-widget.tsx`
- Modify: `apps/web/src/features/onboarding/onboarding-flow.tsx`

**Interfaces:**
- Consumes: the `--radius-card` and `--radius-panel` variables of `globals.css`.
- Produces: nothing new.

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/features/surfaces-radius.test.tsx`:

```tsx
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const featuresDirectory = join(process.cwd(), "src/features");

describe("the radius of the surfaces", () => {
  it("never uses a raw radius on a surface", () => {
    const files = [
      "dashboard/dashboard-screen.tsx",
      "analysis/analysis-dashboard.tsx",
      "coach/coach-dashboard.tsx",
      "missions/missions-widget.tsx",
    ];

    for (const file of files) {
      const source = readFileSync(join(featuresDirectory, file), "utf8");

      expect(source).not.toContain("rounded-md");
      expect(source).not.toContain("rounded-xl");
      expect(source).not.toContain("rounded-2xl");
      expect(source).not.toContain("rounded-[1.75rem]");
    }
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter web exec vitest run src/features/surfaces-radius.test.tsx`

Expected: FAIL — the raw radii are present.

- [ ] **Step 3: Name the two radii in the theme**

In `apps/web/app/globals.css`, the block already holds `--radius-card: 1.5rem;` and `--radius-panel: 1.75rem;`. Keep them. The screens use them through the arbitrary value syntax:

- `rounded-[1.75rem]` becomes `rounded-[var(--radius-panel)]`
- `rounded-2xl` becomes `rounded-[var(--radius-card)]`
- `rounded-xl` becomes `rounded-[var(--radius-card)]`
- `rounded-md` becomes `rounded-[var(--radius-card)]`

`rounded-full` stays: a pill is a shape, not a surface.

- [ ] **Step 4: Apply the change**

Replace every occurrence in the listed files.

- [ ] **Step 5: Run the test to verify it passes**

Run: `pnpm --filter web exec vitest run src/features/surfaces-radius.test.tsx`

Expected: PASS.

- [ ] **Step 6: Verify the landing page already uses the variables**

Run: `rg -c "rounded-\[var\(--radius-" apps/web/src/features/landing/components`

Expected: a non-zero count for every landing component that draws a surface.

- [ ] **Step 7: Run the whole Web suite**

Run: `pnpm --filter web test`

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add apps/web
git commit -m "fix(web): name the radius of every surface"
```

---

## Task 11: The Theme And The Language Controls Leave The Header

Fixes `U-13`.

**Files:**
- Modify: `apps/web/src/features/dashboard/dashboard-screen.tsx`
- Modify: `apps/web/src/features/settings/settings-menu.tsx`

**Interfaces:**
- Consumes: `SettingsMenu` from `@/src/features/settings/settings-menu`.
- Produces: nothing new.

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/features/dashboard/dashboard-header.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Dashboard } from "./dashboard-screen";

describe("the header of the dashboard", () => {
  it("does not hold the settings controls", () => {
    render(<Dashboard />);

    expect(screen.queryByTestId("settings-menu")).not.toBeInTheDocument();
  });
});
```

The dashboard needs its data mocked the way `dashboard-screen.test.tsx` already mocks it; copy that setup.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter web exec vitest run src/features/dashboard/dashboard-header.test.tsx`

Expected: FAIL — the settings menu is in the header.

- [ ] **Step 3: Move the controls to the profile**

- Remove the `SettingsMenu` from the header of `dashboard-screen.tsx`.
- Add the `SettingsMenu` to the profile page of `apps/web/app/(app)/profile/page.tsx`, next to the appearance and the language controls.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter web exec vitest run src/features/dashboard/dashboard-header.test.tsx`

Expected: PASS.

- [ ] **Step 5: Run the whole Web suite**

Run: `pnpm --filter web test`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add apps/web
git commit -m "fix(web): move the settings controls to the profile"
```

---

## Task 12: The Mobile Scales Live In One Place

Fixes `U-11`.

**Files:**
- Modify: `apps/mobile/src/constants/theme.ts`
- Modify: `apps/mobile/src/features/{dashboard,coach,analysis,schedule,nutrition,onboarding}/theme.ts`

**Interfaces:**
- Consumes: `Spacing` and the radius scale of `@/constants/theme`.
- Produces: `Spacing` and `Radius` exported from `apps/mobile/src/constants/theme.ts`, where `Radius` is new.

- [ ] **Step 1: Write the failing test**

Create `apps/mobile/src/features/theme-scales.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { Radius, Spacing } from "@/constants/theme";

describe("the scales of the app", () => {
  it("has one radius scale", () => {
    expect(Object.keys(Radius).length).toBeGreaterThan(0);
    expect(Radius.card).toBeGreaterThan(0);
  });

  it("has one spacing scale", () => {
    expect(Object.keys(Spacing).length).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter mobile exec vitest run src/features/theme-scales.test.ts`

Expected: FAIL — `Radius` does not exist.

- [ ] **Step 3: Add the radius scale to the shared theme**

In `apps/mobile/src/constants/theme.ts`, add a `Radius` object next to `Spacing`. It carries the values the six feature themes duplicate today. Read the six files and take the values that are actually used, so the shared scale is the union of what the product draws:

```ts
/**
 * The radius scale of the app.
 *
 * Every surface of the app reads this scale, so the two clients and the six
 * feature themes never invent a radius of their own.
 */
export const Radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;
```

- [ ] **Step 4: Point the feature themes at the shared scale**

In each of the six feature theme files:

- Delete the local spacing and radius scales.
- Re-export the shared ones under the same names, so the screens that import them keep working:

```ts
export { Radius, Spacing } from "@/constants/theme";
```

- If a feature theme used a value that the shared scale does not carry, add that value to the shared scale — never keep a second definition.

- [ ] **Step 5: Run the test to verify it passes**

Run: `pnpm --filter mobile exec vitest run src/features/theme-scales.test.ts`

Expected: PASS.

- [ ] **Step 6: Verify the duplication is gone**

Run: `rg -c "spacing scale|radius scale" apps/mobile/src/features/*/theme.ts`

Expected: no output.

- [ ] **Step 7: Run the whole Mobile suite**

Run: `pnpm --filter mobile test`

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add apps/mobile/src
git commit -m "refactor(mobile): share one spacing and radius scale"
```

---

## Task 13: The Tab Bar Draws The Same Icons As The Web

Fixes `U-12`.

**Files:**
- Modify: `apps/mobile/src/app/(tabs)/_layout.tsx`
- Create: `apps/mobile/src/components/tab-icon.tsx`

**Interfaces:**
- Consumes: `@expo/vector-icons`, already a dependency of the Mobile app.
- Produces: `TabIcon({ name, color, size }): ReactNode`.

- [ ] **Step 1: Write the failing test**

Create `apps/mobile/src/components/tab-icon.test.tsx`:

```tsx
import { describe, expect, it } from "vitest";

import { TAB_ICONS } from "./tab-icon";

describe("the icons of the tab bar", () => {
  it("maps every destination to an icon", () => {
    expect(Object.keys(TAB_ICONS).sort()).toEqual([
      "coach",
      "home",
      "plan",
      "progress",
      "profile",
    ]);
  });

  it("never uses a bitmap icon", () => {
    for (const name of Object.values(TAB_ICONS)) {
      expect(name).not.toContain(".png");
    }
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter mobile exec vitest run src/components/tab-icon.test.tsx`

Expected: FAIL — the module does not exist.

- [ ] **Step 3: Create the icon map**

Create `apps/mobile/src/components/tab-icon.tsx`:

```tsx
import { Feather } from "@expo/vector-icons";
import type { ComponentProps } from "react";

/**
 * The icon of every destination of the tab bar.
 *
 * The Web draws its navigation with Lucide. The Mobile app draws the same
 * destinations with the vector font of Expo, so the two clients read the
 * same way without shipping a bitmap.
 */
export const TAB_ICONS: Record<string, ComponentProps<typeof Feather>["name"]> = {
  home: "home",
  plan: "calendar",
  coach: "message-circle",
  progress: "trending-up",
  profile: "user",
};
```

The names must be checked against the icon set of `@expo/vector-icons` — a wrong name renders nothing.

- [ ] **Step 4: Use the icons in the tab bar**

In `apps/mobile/src/app/(tabs)/_layout.tsx`, replace every PNG `Image` source with the `Feather` icon, keeping the same active and inactive colors and the same accessible label.

- [ ] **Step 5: Run the test to verify it passes**

Run: `pnpm --filter mobile exec vitest run src/components/tab-icon.test.tsx`

Expected: PASS.

- [ ] **Step 6: Verify no PNG icon remains in the tab bar**

Run: `rg -n "\.png" apps/mobile/src/app/\(tabs\)/_layout.tsx`

Expected: no output.

- [ ] **Step 7: Run the whole Mobile suite**

Run: `pnpm --filter mobile test`

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add apps/mobile/src
git commit -m "fix(mobile): draw the tab icons as vectors"
```

---

## Task 14: The Web Dashboard Keeps Its Data While It Loads

Fixes `U-15`.

**Files:**
- Modify: `apps/web/src/features/dashboard/dashboard-screen.tsx`

**Interfaces:**
- Consumes: nothing new.
- Produces: nothing new.

- [ ] **Step 1: Write the failing test**

Add to `apps/web/src/features/dashboard/dashboard-screen.test.tsx` a test that changes the period while the screen is loaded, and asserts that the previous data stays on screen until the new data arrives.

The test uses the existing mock of `getDashboard`: the first call resolves with the data, the second call is deferred, and the assertion checks that the title of the dashboard is still on the screen between the two.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter web exec vitest run src/features/dashboard/dashboard-screen.test.tsx`

Expected: FAIL — the screen is replaced by the loading state.

- [ ] **Step 3: Keep the loaded data on screen**

In `apps/web/src/features/dashboard/dashboard-screen.tsx`:

- The loading branch renders only when there is **no** data yet:

```ts
if (loadState === "loading" && !dashboard) {
  // the existing loading markup
}
```

- The error branch renders only when there is **no** data yet. When a refresh fails and the previous data is on the screen, the screen shows the data and a compact notice with a retry, instead of blanking the whole screen.
- The period switch sets the load state to `loading` but keeps the `dashboard` state.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm --filter web exec vitest run src/features/dashboard/dashboard-screen.test.tsx`

Expected: PASS.

- [ ] **Step 5: Run the whole Web suite**

Run: `pnpm --filter web test`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/features/dashboard
git commit -m "fix(web): keep the dashboard visible while it refreshes"
```

---

## Task 15: The Shared Primitives

Fixes `U-01` and `U-14`. Runs last, so the primitive encodes the settled screens and not their current duplication.

**Files:**
- Rewrite: `packages/ui/src/button.tsx`
- Rewrite: `packages/ui/src/card.tsx`
- Delete: `packages/ui/src/code.tsx`
- Create: `packages/ui/src/panel.tsx`
- Create: `packages/ui/src/empty-state.tsx`
- Create: `packages/ui/src/error-state.tsx`
- Create: `packages/ui/src/index.ts`
- Modify: `packages/ui/package.json`
- Modify: `apps/web/src/features/missions/missions-widget.tsx`
- Modify: `apps/web/src/features/dashboard/dashboard-screen.tsx`
- Modify: `apps/mobile/src/features/missions/*` (the equivalent screen)

**Interfaces:**
- Consumes: the tokens of `@aivo/theme`.
- Produces:
  - `Button({ variant, size, children, ... })` — the primary, the secondary and the ghost button.
  - `Card({ children, ... })` — the surface of a panel.
  - `Panel({ children, ... })` — a section of a screen.
  - `EmptyState({ title, description, action })` — the invitation to act.
  - `ErrorState({ title, description, onRetry })` — the failure with a way out.

- [ ] **Step 1: Write the failing test**

Create `packages/ui/src/primitives.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EmptyState, ErrorState } from "./index";

describe("the shared primitives", () => {
  it("renders an empty state with its action", () => {
    render(
      <EmptyState
        title="No data yet"
        description="Log your first meal to see it here."
        action={<button type="button">Log a meal</button>}
      />,
    );

    expect(screen.getByText("No data yet")).toBeInTheDocument();
    expect(screen.getByText("Log a meal")).toBeInTheDocument();
  });

  it("renders an error state with a retry", () => {
    const onRetry = vi.fn();

    render(
      <ErrorState
        title="Could not load your dashboard"
        description="Please try again."
        onRetry={onRetry}
      />,
    );

    expect(screen.getByText("Could not load your dashboard")).toBeInTheDocument();
    expect(screen.getByRole("button")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter @aivo/ui exec vitest run src/primitives.test.tsx`

Expected: FAIL — the primitives do not exist.

- [ ] **Step 3: Write the primitives**

Each primitive is a presentational component. It reads a token, never a hex. It never carries a business rule: the copy and the action come from the caller.

`Button` takes `variant: "primary" | "secondary" | "ghost"`, `size: "sm" | "md" | "lg"`, `children`, `disabled`, `onPress`, `type`, and spreads the rest onto the element.

`Card` takes `children` and `className`.

`Panel` takes `children`, `title`, `action` and `className`.

`EmptyState` takes `title`, `description` and `action`.

`ErrorState` takes `title`, `description`, `onRetry` and `retryLabel`.

- [ ] **Step 4: Register the package**

In `packages/ui/package.json`:

- Replace the `exports` with `{".": "./src/index.ts"}` and add `"./*": "./src/*.tsx"` so both the barrel and the direct import work.
- Add `vitest` to the `devDependencies` and a `test` script.
- Add `@aivo/theme` to the `dependencies`.

- [ ] **Step 5: Adopt the primitives in the Web**

In `apps/web/src/features/missions/missions-widget.tsx`, use `ErrorState` for the failure branch and `Panel` for the section.

In `apps/web/src/features/dashboard/dashboard-screen.tsx`, use `ErrorState` for the failure branch.

Add `@aivo/ui` to the `dependencies` of `apps/web/package.json`.

- [ ] **Step 6: Adopt the primitives in the Mobile**

The Mobile app renders with React Native, so the primitives of `packages/ui` cannot be shared as they are. The Web primitives live in `packages/ui`; the Mobile equivalents live in `apps/mobile/src/components/`. This is a deliberate decision recorded in the implementation note: a shared package that renders DOM elements cannot render React Native elements.

Add the Mobile equivalents — `Panel`, `EmptyState` and `ErrorState` — under `apps/mobile/src/components/`, following the existing pattern of `themed-view.tsx` and `themed-text.tsx`.

Use them in `apps/mobile/src/features/missions/screens/` (or wherever the Mobile missions screen lives) and in the Mobile dashboard.

- [ ] **Step 7: Run the test to verify it passes**

Run: `pnpm --filter @aivo/ui exec vitest run src/primitives.test.tsx`

Expected: PASS.

- [ ] **Step 8: Delete the dead code**

Delete `packages/ui/src/code.tsx`. Delete the `alert` from the button and the UTM link from the card — the rewritten primitives carry neither.

- [ ] **Step 9: Run the whole suite**

Run: `pnpm test` and `pnpm check-types` and `pnpm lint`

Expected: PASS for all three.

- [ ] **Step 10: Commit**

```bash
git add packages/ui apps/web apps/mobile
git commit -m "feat(ui): extract the shared primitives"
```

---

## Task 16: The Documentation Is Honest Again

Fixes the bookkeeping of the whole run.

**Files:**
- Modify: `docs/features/ui-ux.md` (section 18)
- Modify: `docs/features/ui-ux-implementation.md`
- Modify: `AGENTS.md`

**Interfaces:**
- Consumes: nothing.
- Produces: nothing.

- [ ] **Step 1: Update the gap table**

In `docs/features/ui-ux.md`, remove every row of section 18 whose gap is closed, or mark it as closed with the commit that closed it. The table must never list a gap that no longer exists.

- [ ] **Step 2: Update the implementation note**

In `docs/features/ui-ux-implementation.md`, remove the closed deviations from the table of section 3, and add the new facts:

- the error-message layer of `@aivo/i18n` and the rule it enforces;
- the decision that the shared primitives are Web-only, and the Mobile equivalents that live in the app;
- the font decision of the Mobile client.

- [ ] **Step 3: Update the status table of `AGENTS.md`**

Change the `ui-ux.md` row to reflect the remaining gaps.

- [ ] **Step 4: Verify the whole repository**

Run: `pnpm lint` and `pnpm check-types` and `pnpm test` and `pnpm build`

Expected: PASS for all four.

- [ ] **Step 5: Commit**

```bash
git add docs AGENTS.md
git commit -m "docs: close the fixed interface gaps"
```

---

## Self-Review

**Spec coverage.** Every gap of `docs/features/ui-ux.md` section 18 maps to exactly one task: `U-01`/`U-14` → Task 15, `U-02` → Task 3, `U-03`/`U-04`/`U-16` → Task 4, `U-05` → Task 7, `U-06` → Task 8, `U-07` → Task 9, `U-08` → Task 10, `U-09` → Task 6, `U-10` → Task 5, `U-11` → Task 12, `U-12` → Task 13, `U-13` → Task 11, `U-15` → Task 14, `U-17` → Task 2. Task 1 is the foundation Task 2 needs. Task 16 is the bookkeeping.

**Type consistency.** `apiErrorMessage(locale, code)` is produced by Task 1 and consumed by Task 2 with the same signature. `apiErrorKey(code)` is produced by Task 1 and used by the test of Task 1. `formatWeight(locale, value)` and `formatSteps(locale, value)` are produced by Task 8 and consumed by Task 8 and by the Web and Mobile screens. `shortDateLabel(date, locale)` is produced by Task 9 and consumed by the four chart components. `Radius` is produced by Task 12 and consumed by the six feature themes. `TAB_ICONS` is produced by Task 13 and consumed by the tab bar.

**Proportion.** The plan states the contract of each change, the exact string values, the exact file paths and the exact commands. The bodies that the implementer writes are the ones the contract does not determine.

**Open questions for the implementer.**

- Task 5 needs the `.ttf` of Plus Jakarta Sans, because `expo-font` does not load a `.woff2` as a bundled asset. If the `.ttf` cannot be obtained, the fallback is to keep `system-ui` on Mobile and close `U-10` as deferred. **Ruling:** try the `.ttf`; if the download is blocked, defer `U-10` and record it.
- Task 15 accepts that the shared primitives cannot cross the Web/Mobile boundary. **Ruling:** Web primitives in `packages/ui`, Mobile equivalents in the app; the duplication is deliberate and is documented.
