# Public Calorie Pages

Status: Implemented (Phase 1)

## 1. Objective

Vietnamese visitors search for the calories of the dishes they eat ("phở bò
bao nhiêu calo"). AIVO already holds a curated food library with the
nutrition of each dish. Public pages that answer these searches bring
visitors who care about nutrition to AIVO, without paid acquisition.

## 2. Pages

```text
/calo           the index of every food of the library, grouped by category
/calo/<slug>    the page of one food
```

- The pages need no account and are outside the signed-in area.
- The slug is the Vietnamese name without diacritics (`pho-bo`, `bun-bo-hue`).
- The pages are in Vietnamese, the language of the searches they answer.

## 3. Content of a food page

1. The category of the food.
2. The heading, written as the search: "{name} bao nhiêu calo?".
3. The answer in one sentence: the weight of a typical serving and its calories.
4. A table of energy, protein, carbohydrates, fat and fiber, for one serving and for 100 g.
5. The source of the numbers, and a note that the real values change with the recipe and the portion.
6. A call to action that starts AIVO for free (`/login`).
7. Links to other foods of the same category.

## 4. Rules

- Every number comes from the curated library through `@aivo/nutrition-content`. A page never writes a number of its own.
- The page states estimates, never a medical claim.
- The page shows no data of a user and calls no endpoint of the API.
- Every page has a title, a description and a canonical address. The sitemap lists every page, and `robots` keeps the signed-in area out of the index.

## 5. Out of scope

- Foods that are not in the curated library. Adding a dish to the library adds its page.
- English pages.
- Structured data (JSON-LD).

## 6. Acceptance criteria

- `/calo` links to the page of every food of the library.
- `/calo/pho-bo` answers "Phở bò bao nhiêu calo?" with the numbers of the library.
- An unknown slug answers 404.
- `/sitemap.xml` lists the home page, `/calo` and every food page.
