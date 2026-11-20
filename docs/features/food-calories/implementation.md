# Public Calorie Pages — Implementation

Specification: `docs/features/food-calories/README.md`.

## Where it lives

| Part | Path |
| --- | --- |
| Slug, serving nutrition, related foods | `packages/nutrition-content/src/food-pages.ts` |
| Tests of the shared logic | `packages/nutrition-content/src/food-pages.test.ts` |
| Copy (vi and en) | `packages/i18n/src/dictionaries/food-pages.ts` |
| Routes | `apps/web/app/calo/page.tsx`, `apps/web/app/calo/[slug]/page.tsx` |
| Components | `apps/web/src/features/food-pages/` |
| Component tests | `apps/web/src/features/food-pages/food-pages.test.tsx` |
| Sitemap and robots | `apps/web/app/sitemap.ts`, `apps/web/app/robots.ts` |
| Public origin of the web app | `packages/navigation/src/public-links.ts` (`AIVO_WEB_URL`) |

## Notes

- The pages are server components and render Vietnamese (`FOOD_PAGE_LOCALE`), so a crawler reads the full content without running JavaScript. The footer is the client footer of the landing page.
- The pages are rendered on request. `generateStaticParams` is not used, because its support in vinext was not verified.
- The routes are not in `NAVIGATION_ROUTES`: that list holds the destinations of the signed-in app only.
- The library holds 81 foods today. 18 popular dishes were added to `foods.ts`, and each one has its own page: `Bún chả`, `Bún thịt nướng`, `Cao lầu`, `Mì Quảng`, `Hủ tiếu`, `Bún riêu cua`, `Bún mắm`, `Bánh canh`, `Cháo lòng`, `Cơm gà`, `Cơm chiên dương châu`, `Xôi xéo`, `Bò kho`, `Gỏi cuốn`, `Chả giò`, `Bánh xèo`, `Bánh cuốn` and `Bánh bao`. Their values are per-100 g estimates of the whole dish as served, and a test checks that the energy of every food matches its macronutrients within 15% + 5 kcal. Adding another dish to `foods.ts` adds its page.
