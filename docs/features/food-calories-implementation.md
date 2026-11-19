# Public Calorie Pages — Implementation

Specification: `docs/features/food-calories.md`.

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
- The library holds 48 foods today. Many popular dishes (bún chả, gỏi cuốn, hủ tiếu) are not in it yet, and adding them to `foods.ts` adds their pages.
