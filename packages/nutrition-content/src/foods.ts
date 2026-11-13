import type { DietTag, FoodCategory, NutritionSummary } from "@aivo/types";

/**
 * A food in the AIVO curated library.
 *
 * The nutrition values are the nutrition of 100 grams of the edible part. The
 * values come from published food composition tables (the USDA FoodData
 * Central reference values and the Vietnamese food composition tables used
 * for the local dishes); they are stored per 100 g so that any portion can be
 * derived from them.
 *
 * The prices are AIVO estimates for a typical Vietnamese serving, not
 * merchant prices. Every price carries the day it was observed so that the
 * user can tell how old an estimate is.
 */
export type CuratedFood = {
  id: string;
  /** The Vietnamese name. This is what the user sees. */
  name: string;
  /** The English name, used when the model returns an English name. */
  nameEn: string;
  category: FoodCategory;
  /** The nutrition of 100 grams. */
  per100g: NutritionSummary;
  /** The weight of a normal serving, in grams. */
  typicalServingGrams: number;
  /** The weight of one piece, when the food is counted in pieces. */
  pieceGrams?: number;
  /** The dietary tags of the food. */
  diet: DietTag[];
  /** The allergens the food contains. */
  allergens: string[];
  /** The estimated price of a serving, in VND. */
  priceVnd?: number;
  /** The moment the price estimate was observed. */
  priceObservedAt?: string;
};

/**
 * The day the curated price estimates were last reviewed.
 *
 * The prices are estimates, so they carry the day they were reviewed rather
 * than pretending to be live merchant prices.
 */
export const CURATED_PRICE_OBSERVED_AT = "2026-11-01";

const food = (
  id: string,
  name: string,
  nameEn: string,
  category: FoodCategory,
  calories: number,
  protein: number,
  carbohydrates: number,
  fat: number,
  fiber: number,
  typicalServingGrams: number,
  options: {
    pieceGrams?: number;
    diet?: DietTag[];
    allergens?: string[];
    priceVnd?: number;
  } = {},
): CuratedFood => ({
  id,
  name,
  nameEn,
  category,
  per100g: { calories, protein, carbohydrates, fat, fiber },
  typicalServingGrams,
  ...(options.pieceGrams === undefined
    ? {}
    : { pieceGrams: options.pieceGrams }),
  diet: options.diet ?? [],
  allergens: options.allergens ?? [],
  ...(options.priceVnd === undefined
    ? {}
    : {
        priceVnd: options.priceVnd,
        priceObservedAt: CURATED_PRICE_OBSERVED_AT,
      }),
});

/**
 * The AIVO curated food library.
 *
 * The library is intentionally focused on the food Vietnamese people actually
 * eat, because the vision model recognises the dish before it recognises the
 * individual ingredient, and the dish names are what the user recognises.
 */
export const FOODS: CuratedFood[] = [
  // Rice and grains.
  food(
    "rice-white-cooked",
    "Cơm trắng",
    "Steamed white rice",
    "RICE",
    130,
    2.7,
    28.2,
    0.3,
    0.4,
    180,
    {
      diet: ["VEGETARIAN", "VEGAN", "HALAL"],
      priceVnd: 5000,
    },
  ),
  food(
    "rice-brown-cooked",
    "Cơm gạo lứt",
    "Steamed brown rice",
    "RICE",
    112,
    2.6,
    23,
    0.9,
    1.6,
    180,
    {
      diet: ["VEGETARIAN", "VEGAN", "HALAL"],
      priceVnd: 6000,
    },
  ),
  food(
    "rice-whole-cooked",
    "Cơm nguyên liệu",
    "Cooked whole grain rice",
    "RICE",
    124,
    3.4,
    25.6,
    1,
    1.8,
    180,
    {
      diet: ["VEGETARIAN", "VEGAN", "HALAL"],
      priceVnd: 6000,
    },
  ),
  food("congee", "Cháo", "Rice congee", "RICE", 46, 1.2, 9.9, 0.2, 0.1, 300, {
    diet: ["VEGETARIAN", "VEGAN", "HALAL"],
    priceVnd: 8000,
  }),
  food(
    "sticky-rice",
    "Xôi",
    "Sticky rice",
    "RICE",
    168,
    3.5,
    35,
    1.2,
    0.6,
    200,
    {
      diet: ["VEGETARIAN", "VEGAN", "HALAL"],
      priceVnd: 15000,
    },
  ),
  food(
    "broken-rice",
    "Cơm tấm",
    "Broken rice",
    "RICE",
    130,
    2.7,
    28.2,
    0.3,
    0.4,
    200,
    {
      diet: ["VEGETARIAN", "VEGAN", "HALAL"],
      priceVnd: 8000,
    },
  ),

  // Noodles.
  food(
    "noodle-rice-cooked",
    "Bánh trôi",
    "Rice vermicelli",
    "NOODLE",
    109,
    2,
    24,
    0.1,
    0.4,
    200,
    {
      diet: ["VEGETARIAN", "VEGAN", "HALAL"],
      priceVnd: 7000,
    },
  ),
  food(
    "noodle-wheat-cooked",
    "Mì",
    "Wheat noodles",
    "NOODLE",
    138,
    4.5,
    25,
    1.6,
    0.9,
    200,
    {
      diet: ["VEGETARIAN", "HALAL"],
      allergens: ["gluten"],
      priceVnd: 7000,
    },
  ),
  food(
    "noodle-egg-noodle",
    "Mì trứng",
    "Egg noodles",
    "NOODLE",
    148,
    5.2,
    25,
    2.4,
    0.8,
    200,
    {
      diet: ["VEGETARIAN", "HALAL"],
      allergens: ["gluten", "egg"],
      priceVnd: 9000,
    },
  ),

  // Bread.
  food(
    "banh-mi",
    "Bánh mì",
    "Vietnamese baguette",
    "BREAD",
    274,
    8.7,
    52,
    3.1,
    2.3,
    80,
    {
      allergens: ["gluten"],
      priceVnd: 7000,
    },
  ),
  food(
    "baguette-white",
    "Bánh mì trắng",
    "White baguette",
    "BREAD",
    265,
    8,
    51,
    2.8,
    2.4,
    80,
    {
      allergens: ["gluten"],
      priceVnd: 5000,
    },
  ),
  food(
    "bread-toast",
    "Bánh mì nướng",
    "Toast bread",
    "BREAD",
    280,
    9,
    50,
    4.2,
    2.6,
    35,
    {
      allergens: ["gluten"],
      priceVnd: 6000,
    },
  ),

  // Soups.
  food("pho-beef", "Phở bò", "Beef pho", "SOUP", 65, 5.4, 6.2, 2.1, 0.7, 700, {
    diet: ["HALAL"],
    allergens: ["beef", "gluten", "soy"],
    priceVnd: 45000,
  }),
  food(
    "pho-chicken",
    "Phở gà",
    "Chicken pho",
    "SOUP",
    60,
    5,
    6,
    1.8,
    0.6,
    700,
    {
      diet: ["HALAL"],
      allergens: ["chicken", "gluten", "soy"],
      priceVnd: 40000,
    },
  ),
  food(
    "bun-bo-hue",
    "Bún bò Huế",
    "Hue beef noodle soup",
    "SOUP",
    87,
    5.8,
    11.5,
    1.7,
    1.1,
    700,
    {
      diet: ["HALAL"],
      allergens: ["beef", "gluten", "soy"],
      priceVnd: 45000,
    },
  ),
  food(
    "canh-chua",
    "Canh chua",
    "Sour soup",
    "SOUP",
    38,
    1.8,
    4.2,
    1.6,
    1.4,
    300,
    {
      diet: ["VEGETARIAN", "VEGAN", "HALAL"],
      priceVnd: 15000,
    },
  ),
  food(
    "miang-xa",
    "Miến xa",
    "Glass noodle soup",
    "SOUP",
    42,
    2.4,
    6.8,
    0.7,
    0.5,
    400,
    {
      diet: ["HALAL"],
      allergens: ["pork", "gluten"],
      priceVnd: 25000,
    },
  ),
  food(
    "chicken-soup-mat",
    "Canh gà",
    "Chicken broth soup",
    "SOUP",
    45,
    4.2,
    1.8,
    2.4,
    0.3,
    350,
    {
      diet: ["HALAL"],
      allergens: ["chicken"],
      priceVnd: 20000,
    },
  ),

  // Meat.
  food(
    "pork-grilled-sliced",
    "Thịt heo nướng",
    "Grilled pork",
    "MEAT",
    240,
    22,
    2,
    15,
    0,
    120,
    {
      diet: ["HALAL", "HIGH_PROTEIN"],
      allergens: ["pork"],
      priceVnd: 45000,
    },
  ),
  food(
    "pork-shoulder-boiled",
    "Thịt vai heo luộc",
    "Boiled pork shoulder",
    "MEAT",
    226,
    21,
    0,
    16,
    0,
    120,
    {
      diet: ["HALAL", "HIGH_PROTEIN"],
      allergens: ["pork"],
      priceVnd: 40000,
    },
  ),
  food(
    "chicken-breast-grilled",
    "Ức gà nướng",
    "Grilled chicken breast",
    "MEAT",
    165,
    31,
    0,
    3.6,
    0,
    150,
    {
      diet: ["HALAL", "HIGH_PROTEIN", "LOW_FAT"],
      priceVnd: 30000,
    },
  ),
  food(
    "chicken-thigh",
    "Đùi gà",
    "Chicken thigh",
    "MEAT",
    209,
    26,
    0,
    10.9,
    0,
    120,
    {
      diet: ["HALAL", "HIGH_PROTEIN"],
      priceVnd: 25000,
    },
  ),
  food(
    "beef-sirloin",
    "Bò mềm",
    "Beef sirloin",
    "MEAT",
    206,
    28,
    0,
    9.6,
    0,
    150,
    {
      diet: ["HALAL", "HIGH_PROTEIN"],
      allergens: ["beef"],
      priceVnd: 75000,
    },
  ),
  food(
    "beef-brisket",
    "Bò hầm",
    "Braised beef brisket",
    "MEAT",
    250,
    24,
    3,
    15,
    0.4,
    150,
    {
      diet: ["HALAL", "HIGH_PROTEIN"],
      allergens: ["beef"],
      priceVnd: 65000,
    },
  ),
  food(
    "pork-sausage",
    "Xúc xích",
    "Pork sausage",
    "MEAT",
    301,
    13,
    3,
    26,
    0,
    60,
    {
      diet: ["HALAL"],
      allergens: ["pork", "gluten"],
      priceVnd: 12000,
    },
  ),
  food(
    "pork-patty",
    "Thịt nướng xay",
    "Minced pork patty",
    "MEAT",
    250,
    18,
    5,
    16,
    0.3,
    100,
    {
      diet: ["HALAL"],
      allergens: ["pork"],
      priceVnd: 35000,
    },
  ),

  // Seafood.
  food(
    "fish-braised",
    "Cá kho",
    "Braised fish",
    "SEAFOOD",
    165,
    22,
    2,
    7.5,
    0.2,
    150,
    {
      diet: ["HALAL", "HIGH_PROTEIN"],
      allergens: ["fish"],
      priceVnd: 50000,
    },
  ),
  food(
    "fish-pomfret",
    "Cá nướng",
    "Grilled pomfret",
    "SEAFOOD",
    155,
    23,
    0,
    6.4,
    0,
    200,
    {
      diet: ["HALAL", "HIGH_PROTEIN"],
      allergens: ["fish"],
      priceVnd: 45000,
    },
  ),
  food("shrimp", "Tôm", "Shrimp", "SEAFOOD", 99, 24, 0.2, 0.3, 0, 100, {
    diet: ["HALAL", "HIGH_PROTEIN", "LOW_FAT"],
    allergens: ["shellfish"],
    priceVnd: 60000,
  }),
  food("squid", "Mực", "Squid", "SEAFOOD", 92, 19, 3, 1.4, 0, 120, {
    diet: ["HALAL", "HIGH_PROTEIN", "LOW_FAT"],
    allergens: ["shellfish"],
    priceVnd: 70000,
  }),

  // Eggs.
  food(
    "egg-boiled",
    "Trứng luộc",
    "Boiled egg",
    "EGG",
    155,
    13,
    1.1,
    11,
    0,
    55,
    {
      pieceGrams: 55,
      diet: ["HALAL", "HIGH_PROTEIN", "VEGETARIAN"],
      allergens: ["egg"],
      priceVnd: 4000,
    },
  ),
  food(
    "egg-fried",
    "Trứng chiên",
    "Fried egg",
    "EGG",
    196,
    13,
    0.9,
    15.3,
    0,
    55,
    {
      pieceGrams: 55,
      diet: ["HALAL", "HIGH_PROTEIN", "VEGETARIAN"],
      allergens: ["egg"],
      priceVnd: 5000,
    },
  ),
  food(
    "egg-omelette",
    "Trứng cuộn",
    "Egg roll",
    "EGG",
    165,
    11,
    3,
    11,
    0.3,
    100,
    {
      diet: ["HALAL", "VEGETARIAN"],
      allergens: ["egg"],
      priceVnd: 12000,
    },
  ),

  // Soy and tofu.
  food(
    "tofu-firm",
    "Đậu hũ",
    "Firm tofu",
    "SOY",
    144,
    17.3,
    2.8,
    8.7,
    2.3,
    120,
    {
      diet: ["VEGETARIAN", "VEGAN", "HALAL", "HIGH_PROTEIN"],
      allergens: ["soy"],
      priceVnd: 12000,
    },
  ),
  food(
    "tofu-soft",
    "Đậu hũ mềm",
    "Silken tofu",
    "SOY",
    61,
    6,
    1.5,
    3.3,
    0.4,
    150,
    {
      diet: ["VEGETARIAN", "VEGAN", "HALAL"],
      allergens: ["soy"],
      priceVnd: 10000,
    },
  ),
  food(
    "soy-milk",
    "Sữa đậu nành",
    "Soy milk",
    "DRINK",
    43,
    3.3,
    4.2,
    1.8,
    0.6,
    250,
    {
      diet: ["VEGETARIAN", "VEGAN", "HALAL"],
      allergens: ["soy"],
      priceVnd: 10000,
    },
  ),
  food("mung-bean", "Đậu xanh", "Mung bean", "SOY", 105, 6, 19, 0.4, 6, 80, {
    diet: ["VEGETARIAN", "VEGAN", "HALAL"],
    priceVnd: 8000,
  }),

  // Vegetables.
  food(
    "cucumber",
    "Dưa leo",
    "Cucumber",
    "VEGETABLE",
    15,
    0.7,
    3.6,
    0.1,
    0.5,
    100,
    {
      diet: ["VEGETARIAN", "VEGAN", "HALAL", "LOW_FAT"],
      priceVnd: 4000,
    },
  ),
  food(
    "tomato",
    "Cà chua",
    "Tomato",
    "VEGETABLE",
    18,
    0.9,
    3.9,
    0.2,
    1.2,
    120,
    {
      diet: ["VEGETARIAN", "VEGAN", "HALAL", "LOW_FAT"],
      priceVnd: 5000,
    },
  ),
  food("carrot", "Cà rốt", "Carrot", "VEGETABLE", 41, 0.9, 9.6, 0.2, 2.8, 80, {
    diet: ["VEGETARIAN", "VEGAN", "HALAL", "LOW_FAT"],
    priceVnd: 4000,
  }),
  food(
    "cabbage",
    "Bắp cải",
    "Cabbage",
    "VEGETABLE",
    25,
    1.3,
    5.8,
    0.1,
    2.5,
    150,
    {
      diet: ["VEGETARIAN", "VEGAN", "HALAL", "LOW_FAT"],
      priceVnd: 5000,
    },
  ),
  food(
    "water-spinach",
    "Rau muống",
    "Water spinach",
    "VEGETABLE",
    20,
    2.2,
    2.7,
    0.3,
    2.2,
    150,
    {
      diet: ["VEGETARIAN", "VEGAN", "HALAL", "LOW_FAT"],
      priceVnd: 5000,
    },
  ),
  food(
    "morning-glory",
    "Rau muống xào",
    "Stir fried morning glory",
    "VEGETABLE",
    60,
    3,
    4.5,
    3.6,
    2,
    150,
    {
      diet: ["VEGETARIAN", "VEGAN", "HALAL"],
      allergens: ["soy"],
      priceVnd: 20000,
    },
  ),
  food(
    "broccoli",
    "Bông cải xanh",
    "Broccoli",
    "VEGETABLE",
    34,
    2.8,
    6.6,
    0.4,
    2.6,
    150,
    {
      diet: ["VEGETARIAN", "VEGAN", "HALAL", "LOW_FAT"],
      priceVnd: 12000,
    },
  ),
  food("corn", "Ngô", "Sweet corn", "VEGETABLE", 86, 3.3, 19, 1.4, 2, 120, {
    diet: ["VEGETARIAN", "VEGAN", "HALAL"],
    priceVnd: 8000,
  }),
  food("onion", "Hành", "Onion", "VEGETABLE", 40, 1.1, 9.3, 0.1, 1.7, 50, {
    diet: ["VEGETARIAN", "VEGAN", "HALAL", "LOW_FAT"],
    priceVnd: 3000,
  }),
  food("garlic", "Tỏi", "Garlic", "VEGETABLE", 149, 6.4, 33, 0.5, 2.1, 10, {
    diet: ["VEGETARIAN", "VEGAN", "HALAL", "LOW_FAT"],
    priceVnd: 2000,
  }),

  // Fruits.
  food("banana", "Chuối", "Banana", "FRUIT", 89, 1.1, 22.8, 0.3, 2.6, 120, {
    pieceGrams: 120,
    diet: ["VEGETARIAN", "VEGAN", "HALAL"],
    priceVnd: 5000,
  }),
  food("mango", "Xoài", "Mango", "FRUIT", 60, 0.8, 15, 0.4, 1.6, 150, {
    diet: ["VEGETARIAN", "VEGAN", "HALAL"],
    priceVnd: 8000,
  }),
  food(
    "dragon-fruit",
    "Thanh long",
    "Dragon fruit",
    "FRUIT",
    51,
    1.1,
    12.8,
    0.2,
    2.8,
    200,
    {
      diet: ["VEGETARIAN", "VEGAN", "HALAL"],
      priceVnd: 10000,
    },
  ),
  food("pomelo", "Bưởi", "Pomelo", "FRUIT", 42, 0.9, 9.5, 0.2, 1.3, 200, {
    diet: ["VEGETARIAN", "VEGAN", "HALAL"],
    priceVnd: 12000,
  }),
  food("orange", "Cam", "Orange", "FRUIT", 47, 0.9, 11.8, 0.1, 2.4, 150, {
    diet: ["VEGETARIAN", "VEGAN", "HALAL"],
    priceVnd: 8000,
  }),
  food(
    "watermelon",
    "Dưa hấu",
    "Watermelon",
    "FRUIT",
    30,
    0.6,
    7.6,
    0.2,
    0.4,
    200,
    {
      diet: ["VEGETARIAN", "VEGAN", "HALAL", "LOW_FAT"],
      priceVnd: 8000,
    },
  ),

  // Drinks.
  food(
    "coffee-milk",
    "Cà phê sữa",
    "Vietnamese coffee with condensed milk",
    "DRINK",
    62,
    1.4,
    10,
    1.9,
    0,
    250,
    {
      allergens: ["dairy"],
      priceVnd: 15000,
    },
  ),
  food(
    "coffee-black",
    "Cà phê đen",
    "Black coffee",
    "DRINK",
    2,
    0.3,
    0,
    0,
    0,
    250,
    {
      diet: ["VEGETARIAN", "VEGAN", "HALAL", "LOW_FAT"],
      priceVnd: 10000,
    },
  ),
  food("milk-tea", "Trà sữa", "Milk tea", "DRINK", 68, 1.2, 13, 1.5, 0.2, 400, {
    allergens: ["dairy"],
    priceVnd: 25000,
  }),
  food(
    "fruit-juice",
    "Nước cam",
    "Orange juice",
    "DRINK",
    45,
    0.7,
    10.4,
    0.2,
    0.2,
    250,
    {
      diet: ["VEGETARIAN", "VEGAN", "HALAL"],
      priceVnd: 15000,
    },
  ),

  // Snacks.
  food(
    "banh-trang",
    "Bánh tráng",
    "Prawn cracker",
    "SNACK",
    390,
    8,
    66,
    8,
    1,
    30,
    {
      allergens: ["shellfish", "gluten"],
      priceVnd: 5000,
    },
  ),
  food(
    "banh-me",
    "Bánh mè",
    "Vietnamese baguette with fillings",
    "SNACK",
    230,
    11,
    28,
    8,
    1.5,
    200,
    {
      allergens: ["gluten", "pork"],
      priceVnd: 25000,
    },
  ),
  food(
    "peanut",
    "Đậu phộng",
    "Peanuts",
    "SNACK",
    567,
    25.8,
    16.1,
    49.2,
    8.5,
    30,
    {
      allergens: ["peanut"],
      priceVnd: 6000,
    },
  ),
  food(
    "potato-chips",
    "Khoai tây chiên",
    "Potato chips",
    "SNACK",
    536,
    6.6,
    53,
    34.6,
    4.8,
    50,
    {
      priceVnd: 10000,
    },
  ),
  food("yogurt", "Sữa chua", "Yogurt", "SNACK", 61, 3.5, 4.7, 3.3, 0, 150, {
    allergens: ["dairy"],
    priceVnd: 12000,
  }),
  food(
    "banana-chips",
    "Chuối chiên",
    "Banana chips",
    "SNACK",
    547,
    6,
    62,
    29,
    3.4,
    30,
    {
      priceVnd: 8000,
    },
  ),
];

/**
 * The curated food library, indexed by id.
 */
export const FOOD_BY_ID: ReadonlyMap<string, CuratedFood> = new Map(
  FOODS.map((entry) => [entry.id, entry]),
);
