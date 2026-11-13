import { FOODS } from "./foods";
import type { CuratedFood } from "./foods";
import type { CuratedMeal } from "./types";

/**
 * The AIVO curated meal library.
 *
 * The library holds the dishes a Vietnamese person actually cooks and eats, so
 * that the recommendation and the meal plan stay inside the food culture of
 * the user instead of proposing a generic western diet.
 */

const food = (id: string): CuratedFood => {
  const found = FOODS.find((entry) => entry.id === id);
  if (!found) {
    throw new Error(`The curated food "${id}" does not exist.`);
  }
  return found;
};

const PRICE_OBSERVED_AT = "2026-11-01";

const meal = (
  id: string,
  name: string,
  nameEn: string,
  mealTypes: CuratedMeal["mealTypes"],
  ingredients: { id: string; grams: number }[],
  priceVnd: number,
  prepMinutes: number,
  diet: CuratedFood["diet"],
  allergens: string[],
  steps: string[],
): CuratedMeal => ({
  id,
  name,
  nameEn,
  mealTypes,
  ingredients: ingredients.map((ingredient) => ({
    food: food(ingredient.id),
    grams: ingredient.grams,
  })),
  priceVnd,
  priceObservedAt: PRICE_OBSERVED_AT,
  prepMinutes,
  diet,
  allergens,
  steps,
});

export const MEALS: CuratedMeal[] = [
  // Breakfasts.
  meal(
    "meal-bo-trung-phan",
    "Bánh mì ốp la",
    "Fried egg baguette",
    ["BREAKFAST"],
    [
      { id: "banh-mi", grams: 80 },
      { id: "egg-fried", grams: 55 },
    ],
    18000,
    10,
    ["VEGETARIAN"],
    ["gluten", "egg"],
    ["Hơi nướng bánh mì cho giòn", "Chiên trứng, cho lên bánh"],
  ),
  meal(
    "meal-chao-ga",
    "Cháo gà",
    "Chicken congee",
    ["BREAKFAST"],
    [
      { id: "congee", grams: 350 },
      { id: "chicken-thigh", grams: 60 },
      { id: "onion", grams: 20 },
    ],
    25000,
    30,
    ["HALAL"],
    ["chicken"],
    ["Nấu cháo nhừ với gà", "Nêm nếm vừa ăn, rắc hành lá"],
  ),
  meal(
    "meal-trung-luan-rau",
    "Trứng luộc, rau, bánh mì",
    "Boiled eggs, vegetables and bread",
    ["BREAKFAST"],
    [
      { id: "egg-boiled", grams: 110 },
      { id: "cucumber", grams: 80 },
      { id: "tomato", grams: 80 },
      { id: "baguette-white", grams: 60 },
    ],
    20000,
    10,
    ["VEGETARIAN"],
    ["egg", "gluten"],
    ["Luộc trứng", "Cắt rau, cắt bánh mì"],
  ),
  meal(
    "meal-sua-chua-yeu",
    "Sữa chua, yến mạch, chuối",
    "Yogurt, oats and banana",
    ["BREAKFAST"],
    [
      { id: "yogurt", grams: 150 },
      { id: "banana", grams: 120 },
    ],
    18000,
    5,
    ["VEGETARIAN"],
    ["dairy"],
    ["Cho yến mạch vào sữa chua", "Cắt chuối bên trên"],
  ),
  meal(
    "meal-mì-ga-trung",
    "Mì gà trứng",
    "Egg noodles with chicken",
    ["BREAKFAST", "LUNCH"],
    [
      { id: "noodle-egg-noodle", grams: 200 },
      { id: "chicken-thigh", grams: 80 },
      { id: "water-spinach", grams: 100 },
      { id: "garlic", grams: 5 },
    ],
    30000,
    15,
    ["HALAL"],
    ["gluten", "egg", "chicken"],
    ["Luộc mì", "Xào thịt gà với tỏi", "Cho rau vào xào"],
  ),
  meal(
    "meal-banh-mi-thit",
    "Bánh mì thịt",
    "Pork baguette",
    ["BREAKFAST", "LUNCH"],
    [
      { id: "banh-me", grams: 200 },
    ],
    25000,
    5,
    ["HALAL"],
    ["gluten", "pork"],
    ["Mua bánh mì thịt nguội", "Thêm dưa leo, nước mắm"],
  ),

  // Lunches.
  meal(
    "meal-com-tam-suon",
    "Cơm tấm sườn",
    "Broken rice with grilled pork",
    ["LUNCH", "DINNER"],
    [
      { id: "broken-rice", grams: 220 },
      { id: "pork-grilled-sliced", grams: 120 },
      { id: "egg-fried", grams: 55 },
      { id: "tomato", grams: 60 },
    ],
    55000,
    30,
    ["HALAL"],
    ["pork", "egg"],
    ["Nướng thịt", "Luộc trứng", "Đổ nước mắm chua vào cơm"],
  ),
  meal(
    "meal-com-ga-xe",
    "Cơm gà",
    "Rice with chicken",
    ["LUNCH", "DINNER"],
    [
      { id: "rice-white-cooked", grams: 200 },
      { id: "chicken-thigh", grams: 130 },
      { id: "cucumber", grams: 60 },
    ],
    40000,
    35,
    ["HALAL", "HIGH_PROTEIN"],
    ["chicken"],
    ["Gà thảo, luộc", "Chặt thành miếng", "Ăn với cơm và dưa leo"],
  ),
  meal(
    "meal-bun-thit-nuong",
    "Bún thịt nướng",
    "Grilled pork noodle bowl",
    ["LUNCH", "DINNER"],
    [
      { id: "noodle-rice-cooked", grams: 200 },
      { id: "pork-grilled-sliced", grams: 100 },
      { id: "cucumber", grams: 80 },
      { id: "peanut", grams: 20 },
    ],
    50000,
    25,
    ["HALAL"],
    ["pork", "peanut"],
    ["Nướng thịt", "Pha nước mắm", "Trộn bún với rau"],
  ),
  meal(
    "meal-pho-bo",
    "Phở bò",
    "Beef pho",
    ["LUNCH", "DINNER"],
    [
      { id: "pho-beef", grams: 700 },
    ],
    45000,
    10,
    ["HALAL"],
    ["beef", "gluten", "soy"],
    ["Mở nắp, hơi nóng", "Thêm hành và rau"],
  ),
  meal(
    "meal-bun-bo-hue",
    "Bún bò Huế",
    "Hue beef noodle soup",
    ["LUNCH", "DINNER"],
    [
      { id: "bun-bo-hue", grams: 700 },
    ],
    45000,
    10,
    ["HALAL"],
    ["beef", "gluten", "soy"],
    ["Ăn nóng", "Thêm rau sống và chanh"],
  ),
  meal(
    "meal-com-rau-muong",
    "Cơm rau muống xào thịt",
    "Rice with stir fried water spinach and pork",
    ["LUNCH", "DINNER"],
    [
      { id: "rice-white-cooked", grams: 200 },
      { id: "morning-glory", grams: 150 },
      { id: "pork-patty", grams: 80 },
    ],
    45000,
    20,
    ["HALAL"],
    ["pork", "soy"],
    ["Xào rau", "Xào thịt", "Dọn ra cơm"],
  ),
  meal(
    "meal-banh-mi-thit-nuong",
    "Bánh mì thịt nướng",
    "Grilled pork baguette",
    ["LUNCH"],
    [
      { id: "banh-me", grams: 220 },
    ],
    30000,
    5,
    ["HALAL"],
    ["gluten", "pork"],
    ["Nướng thịt", "Bánh mì ốp thịt, rau"],
  ),

  // Dinners.
  meal(
    "meal-ca-kho-tom",
    "Cá kho, cơm, cải xanh",
    "Braised fish with rice and greens",
    ["DINNER"],
    [
      { id: "fish-braised", grams: 150 },
      { id: "rice-white-cooked", grams: 200 },
      { id: "cabbage", grams: 120 },
    ],
    55000,
    30,
    ["HALAL", "HIGH_PROTEIN"],
    ["fish"],
    ["Kho cá với nước mắm", "Luộc cải", "Dọn ra đĩa"],
  ),
  meal(
    "meal-dau-hu-rau",
    "Đậu hũ xào rau",
    "Tofu with vegetables",
    ["DINNER"],
    [
      { id: "rice-white-cooked", grams: 200 },
      { id: "tofu-firm", grams: 150 },
      { id: "broccoli", grams: 120 },
      { id: "garlic", grams: 5 },
    ],
    35000,
    20,
    ["VEGETARIAN", "VEGAN", "HIGH_PROTEIN"],
    ["soy"],
    ["Xào tỏi", "Cho đậu hũ vào", "Thêm rau, nêm nếm"],
  ),
  meal(
    "meal-mung-thit",
    "Đậu xanh nấu thịt",
    "Mung bean stew with pork",
    ["DINNER"],
    [
      { id: "rice-white-cooked", grams: 200 },
      { id: "mung-bean", grams: 120 },
      { id: "pork-patty", grams: 80 },
    ],
    40000,
    40,
    ["HALAL"],
    ["pork"],
    ["Nấu đậu xanh với thịt", "Nêm vừa ăn"],
  ),
  meal(
    "meal-trung-cuon-rau",
    "Trứng cuộn rau",
    "Egg roll with vegetables",
    ["BREAKFAST", "DINNER"],
    [
      { id: "rice-white-cooked", grams: 180 },
      { id: "egg-omelette", grams: 120 },
      { id: "morning-glory", grams: 100 },
    ],
    30000,
    15,
    ["VEGETARIAN"],
    ["egg", "soy"],
    ["Trộn trứng với rau", "Cuộn chảo", "Ăn với cơm"],
  ),
  meal(
    "meal-canh-chua-com",
    "Canh chua, cá kho, cơm",
    "Sour soup, braised fish and rice",
    ["DINNER"],
    [
      { id: "canh-chua", grams: 300 },
      { id: "fish-braised", grams: 120 },
      { id: "rice-white-cooked", grams: 200 },
    ],
    50000,
    35,
    ["HALAL"],
    ["fish"],
    ["Nấu canh chua", "Kho cá", "Dọn bàn"],
  ),

  // Snacks.
  meal(
    "meal-ca-phe-sua",
    "Cà phê sữa",
    "Coffee with condensed milk",
    ["SNACK", "BREAKFAST"],
    [
      { id: "coffee-milk", grams: 250 },
    ],
    15000,
    5,
    ["VEGETARIAN"],
    ["dairy"],
    ["Pha cà phê", "Thêm sữa đặc"],
  ),
  meal(
    "meal-tra-sua",
    "Trà sữa",
    "Milk tea",
    ["SNACK"],
    [
      { id: "milk-tea", grams: 400 },
    ],
    25000,
    5,
    ["VEGETARIAN"],
    ["dairy"],
    ["Pha trà sữa"],
  ),
  meal(
    "meal-banh-chuoi",
    "Bánh chuối",
    "Fried banana cake",
    ["SNACK"],
    [
      { id: "banana", grams: 240 },
    ],
    12000,
    15,
    ["VEGETARIAN", "VEGAN"],
    [],
    ["Chuối chín", "Chiên vàng", "Ăn nóng"],
  ),
  meal(
    "meal-dau-phong",
    "Đậu phộng",
    "Peanuts",
    ["SNACK"],
    [
      { id: "peanut", grams: 30 },
    ],
    6000,
    1,
    ["VEGETARIAN", "VEGAN"],
    ["peanut"],
    [],
  ),
  meal(
    "meal-sua-chua",
    "Sữa chua",
    "Yogurt",
    ["SNACK"],
    [
      { id: "yogurt", grams: 150 },
    ],
    12000,
    1,
    ["VEGETARIAN"],
    ["dairy"],
    [],
  ),
  meal(
    "meal-tra-chan",
    "Nước cam",
    "Orange juice",
    ["SNACK", "BREAKFAST"],
    [
      { id: "fruit-juice", grams: 250 },
    ],
    15000,
    5,
    ["VEGETARIAN", "VEGAN"],
    [],
    ["Vắt cam"],
  ),
];

/**
 * The curated meal library, indexed by id.
 */
export const MEAL_BY_ID: ReadonlyMap<string, CuratedMeal> = new Map(
  MEALS.map((entry) => [entry.id, entry]),
);
