# Landing Page — Implementation Notes

> Specification: `docs/features/landing-page/README.md`

## 1. Where it lives

| Part | File |
| --- | --- |
| Page | `apps/web/src/features/landing/landing-page.tsx` |
| Sections | `apps/web/src/features/landing/components/*.tsx`, in the order of §8 of the specification |
| Copy | `packages/i18n/src/dictionaries/landing.ts` (and `nav.ts` for the navigation) |
| Sample data of the charts | `apps/web/src/features/landing/components/demo-data.ts` |
| Palette of the landing page | `packages/theme/src/landing-colors.ts` |
| Images | `apps/web/public/landing/*.jpg` |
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

## The Stitch redesign (2026-11-23)

The landing page was rebuilt on the design of the Stitch screen "AIVO - Trang
chủ tổng hợp chi tiết & trực quan" (project `htdung-aivo`, screen
`2fa3fc968da140db91b6a1581d5b6172`). The layout, the components and the
structure follow that design exactly; the copy was rewritten to match the
headings of the design, and the claims were made truthful.

### 3.1 The palette

The design is a deep forest green with mint accents. The signed-in experience
of AIVO keeps its own navy theme, so the landing palette is separate and
lives in `packages/theme/src/landing-colors.ts`:

- `forestScale` — 950 (`#030B07`) to 500 (`#234A38`).
- `mintScale` — 300 (`#6EE7B7`) to 600 (`#059669`).
- `landingGlass` and `landingGlassBorder` — the card of the design.

`apps/web/app/globals.css` maps them to `--color-forest-*` and `--color-mint-*`
inside `@theme`, so the Tailwind utilities of the design (`bg-forest-900`,
`text-mint-400`) work without touching the tokens of the product. The utility
classes `.aivo-glass`, `.aivo-glass-hover`, `.aivo-glow` and `.aivo-pill`, and
the animations `.aivo-packet`, `.aivo-flow` and `.aivo-core`, live there too.

The landing page sits on its own field: `landing-page.tsx` wraps the page in a
`bg-forest-900` element rather than changing the body, because the body
belongs to the signed-in experience.

### 3.2 The sections

The order of the design is followed. Every section has a file of its own:

| Section | File |
| --- | --- |
| Navigation | `navbar.tsx` |
| Hero | `hero.tsx` |
| How it works | `how-it-works.tsx` |
| Real-life situations | `real-life-section.tsx` |
| AI Coach | `ai-coach-section.tsx` |
| Eight pillars | `features-section.tsx` |
| Nutrition + training | `day-explorer.tsx` |
| Progress | `progress-section.tsx`, `progress-explorer.tsx` |
| Vietnamese food | `vietnam-first-section.tsx` |
| Pricing and FAQ | `pricing-section.tsx`, `pricing-faq.tsx` |
| Personalization | `personalization-section.tsx` |
| Final call to action | `final-cta.tsx` |
| Footer | `footer.tsx` |

The order of the page is the order of the menu bar: a link of the navigation
points at a section, and that section is the next one the visitor reads. The
progress dashboard therefore comes before the Vietnamese food and the pricing,
because that is where the navigation links to them. `landing-page.test.tsx`
and `e2e/landing.spec.ts` both check that the order of the sections is the
order of the anchors of the menu.

The shared pieces of the design are `landing-primitives.tsx` (`GlassCard`,
`LivePill`, `Metric`, `ShareTrack`, `ProgressTrack`) and `logo.tsx`
(`LandingLogo`).

### 3.3 Truthful claims

The design carries numbers that the product cannot prove. They were replaced
by the real ones, and the page never shows a number it cannot read:

- The food library is `FOODS` of `@aivo/nutrition-content`: the page says
  "{count} món trong thư viện" with the real size of the library (81), not the
  "1.500+ Món Việt" of the design.
- The dishes of the Vietnam-first section are read from that library through
  `scaleToGrams`, so "Phở bò" shows its real 455 kcal and its real macros.
  The images are named after the id of the dish (`dish-bun-bo-hue.jpg`).
- The accuracy percentages of the design ("99.1%", "98.4% Acc") are gone:
  there is no measurement behind them.
- The trial line reads the trial days of `GET /billing/plans`, as before.
- The charts stay labelled "Dữ liệu minh hoạ": the numbers of
  `demo-data.ts` are an example, not a measurement.

The page keeps the promise it can keep, and the design keeps its layout.

### 3.4 The images

The ten images of the design were downloaded from the hosted URLs of Stitch
into `apps/web/public/landing/`: `hero-woman.jpg`, `step1-about.jpg`,
`step2-plan.jpg`, `showcase-workout.jpg`, `showcase-exercise.jpg`,
`scan-phobo.jpg`, `dish-broken-rice.jpg`, `dish-banh-mi.jpg` and
`dish-bun-bo-hue.jpg`. They are plain `<img>` elements, so the page needs no
image optimizer at build time.

### 3.5 What was removed

`product-preview.tsx`, `nutrition-training-section.tsx` and `section-header.tsx`
were the components of the previous design. Nothing referenced them after the
rebuild, so they were deleted.

### 3.6 The tests

`landing-page.test.tsx` and `apps/web/e2e/landing.spec.ts` follow the new
headings. The tab test of `landing-interactive.test.tsx` reads the label of a
tab without its icon, because the icon of the design sits inside the button.

`surfaces-radius.test.tsx` keeps the whole surface of the app on the radius
tokens of the theme, so the new sections name `--radius-card`,
`--radius-panel` and `--radius-control` instead of writing a radius out.

### 3.7 The measure of the page (2026-11-23)

Two problems of the first build of the design were fixed.

**The hero had no aspect ratio.** The card of the hero photo was written
`aspect-4/4.8`, which is a Tailwind v3 name. Tailwind v4 does not have it, so
no rule was ever generated and the photo fell back to the ratio of the file
itself: a wide 1408×768 landscape band, with the two floating cards of the
design hanging off a squat frame. The utility is now `aspect-[4/4.8]`, the
v4 spelling, and the card is the tall 4:4.8 portrait of the design again.

**The container was too narrow.** The design measures `max-w-7xl` (1280px).
The page measured 1240px, so every column was 20px narrower than the design
and the hero was 570px wide instead of 592px. `Container` now measures
`max-w-[1280px]`, and the navigation uses the same measure, so the header and
the sections share one rhythm.

The measure is a prop of `Container` (`wide`, `reading`, `reference`) and
not a utility of the caller. Two `max-w` utilities on the same element are
ordered by their name and not by the order of the markup, so the legal pages
(`max-w-[760px]`) and the calorie pages (`max-w-[960px]`) were silently
rendering at the width of the landing page. The prop removes that trap.

A wide screen now shows more field, not longer lines: the content stays at
1280px and centres itself. `e2e/landing.spec.ts` checks the measure at
1920px.
