# Landing Page — Implementation Notes

> Specification: `docs/features/landing-page/README.md`

## 1. Where it lives

| Part | File |
| --- | --- |
| Page | `apps/web/src/features/landing/landing-page.tsx` |
| Sections | `apps/web/src/features/landing/components/*.tsx`, in the order of §8 of the specification |
| Copy | `packages/i18n/src/dictionaries/landing.ts` (and `nav.ts` for the navigation) |
| Sample data of the charts | `apps/web/src/features/landing/components/demo-data.ts` |
| Tests | `landing-page.test.tsx`, `landing-interactive.test.tsx`, `landing-colors.test.ts`, `apps/web/e2e/landing.spec.ts` |

## 2. Deviations from the specification

### 2.1 Interactive charts with sample data (2026-11-17)

At the request of the product owner the page shows charts a visitor can
explore, instead of static pictures.

- **Progress** (`progress-explorer.tsx`): the four cards of §16 (Body,
  Nutrition, Training, Habits) became real tabs (WAI-ARIA tab pattern: one Tab
  stop, arrow keys, Home and End). Body draws the weight with a 4 / 8 / 12-week
  switch; Nutrition draws the calories of a week against the target; Training
  draws the minutes per week; Habits shows a twelve-week grid of the days the
  goals were reached (filled versus outlined, never color alone).
- **Nutrition + training** (`day-explorer.tsx`): the visitor picks a day of the
  week and both cards follow, which shows that the meals and the workout
  belong to one plan. Sunday is a day of rest.
- **Shared chart** (`sample-chart.tsx`): an SVG that renders on the server, so
  the page still reads without JavaScript (§27). The data points are HTML
  elements laid over the SVG: one Tab stop, arrow keys, an accessible name per
  point ("Tuần 1: 78,0 kg"), and a tooltip on hover and focus. The line draws
  in once with the existing `aivo-draw` animation, which respects reduced
  motion (§22).
- **Honesty.** Every chart carries the label "Dữ liệu minh hoạ" / "Sample
  data". The numbers are written out by hand in `demo-data.ts`; the summaries
  (for example "-5,8 kg in 12 weeks", "86% consistent") are stored next to the
  series they describe and never calculated on the page.
- **No chart library.** The charts are plain SVG and CSS, so the landing page
  ships no Recharts (§28).

### 2.2 Pricing section (2026-11-17)

`pricing-section.tsx` adds a section between Vietnam-first and the final call
to action, linked from the navigation and the footer (`#pricing`).

- The plans, the prices, the trial and every limit come from the public
  catalogue `GET /billing/plans`. A price is never written in the page. While
  the catalogue cannot be read, the section says so and offers to read it
  again; it never shows a price of its own.
- The features compared on a card are `PRICING_FEATURES` of
  `@aivo/billing-content`, worded by `entitlementLimitCopy`. The safety
  feature (`HEALTH_AI`) is never presented as something a plan buys.
- The card of AIVO Plus is marked "Đề xuất" (recommended). The page never
  claims a plan is "the most popular": there is no data for it.
- AIVO takes no online payment yet, so every card leads to the sign-up and the
  section says so. The trial line reads the trial days of the catalogue.

### 2.3 Copy review (2026-11-17)

The Vietnamese copy was rewritten where it read as a translation: the hero
("Dành riêng cho bạn."), "Bớt phỏng đoán. Điều chỉnh theo bạn.", "Ăn và tập,
chung một kế hoạch.", "Cho cuộc sống thật. Và bữa ăn thật của bạn.", and the
smaller labels ("Thân trên", "Tinh bột", "AIVO theo dõi gì"). The English copy
keeps the wording of the specification.

## Pricing and conversion (2026-11-19)

- The pricing section opens on the yearly period, with the per-month equivalent and the yearly saving (`subscription.price.perMonth`, `subscription.price.annualSaving`).
- Free keeps "Bắt đầu miễn phí"; Plus and Pro offer the 7-day Pro trial. Every card goes to `/login`.
- The "AIVO chưa nhận thanh toán" footnote shows only while `checkoutAvailable` is false.
- The product preview says "bước" instead of "steps" (`landing.stepsUnit`).
- The closed mobile menu is `inert`, so its links no longer take the keyboard focus.

## Shorter page and the trial line (2026-11-19)

These are deviations from §8 and §31, and the specification was revised with them.

- The Connected Value Strip (`value-strip.tsx`) was removed. It repeated the hero subtitle and the steps of How AIVO Works, and it cost about 700px on a phone.
- The pricing now follows Nutrition + Training. On a 390px phone it starts at about 5,000px instead of 9,300px. Progress, Personalization and Vietnam-first follow it.
- The `#features` anchor moved to the Nutrition + Training section, so the navigation and the footer still have a target. The links of both now follow the order of the page.
- The hero headline is `2.25rem` below the `sm` breakpoint, so the three lines of §10 stay three lines on a 390px phone. Before the change it broke into four. `e2e/landing.spec.ts` checks the line count.
- The hero shows the optional supporting line of §10 as `landing.heroTrial`: "Dùng thử AIVO Pro {days} ngày sau khi thiết lập. Không cần thẻ." The days come from `GET /billing/plans`. The line is hidden while the catalogue is unknown and for a signed-in visitor, because the trial starts after the onboarding and is granted once.
- The footer links to the public calorie pages (`/calo`, see `food-calories.md`). Its `anchorBase` prop points the section anchors at the home page when the footer is rendered on another page.
