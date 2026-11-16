import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FoodLibraryScreen } from "./food-library-screen";

const push = vi.fn();
const replace = vi.fn();

const router = { push, replace };

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

const searchFoods = vi.fn();
const createMeal = vi.fn();

vi.mock("./api", () => ({
  searchFoods: (query: string) => searchFoods(query),
  createMeal: (input: unknown) => createMeal(input),
  ApiError: class ApiError extends Error {
    readonly code: string;

    constructor(code: string, message: string) {
      super(message);
      this.code = code;
    }
  },
}));

const rice = {
  id: "food-rice",
  name: "Cơm trắng",
  nameEn: "Steamed rice",
  category: "RICE",
  nutritionPer100g: {
    calories: 130,
    protein: 2.7,
    carbohydrates: 28.2,
    fat: 0.3,
    fiber: 0.4,
  },
  typicalServingGrams: 180,
};

const egg = {
  id: "food-egg",
  name: "Trứng gà",
  nameEn: "Chicken egg",
  category: "PROTEIN",
  nutritionPer100g: {
    calories: 143,
    protein: 12.6,
    carbohydrates: 0.7,
    fat: 9.5,
    fiber: 0,
  },
  typicalServingGrams: 50,
};

describe("FoodLibraryScreen", () => {
  beforeEach(() => {
    push.mockReset();
    replace.mockReset();
    searchFoods.mockReset();
    createMeal.mockReset();
    searchFoods.mockResolvedValue([rice]);
  });

  it("opens on the invitation to search, without a request", async () => {
    render(<FoodLibraryScreen />);

    expect(await screen.findByTestId("nutrition-library-search")).toBeInTheDocument();
    expect(searchFoods).not.toHaveBeenCalled();
  });

  it("searches the library with the typed term", async () => {
    const user = userEvent.setup();
    render(<FoodLibraryScreen />);

    await user.type(await screen.findByTestId("nutrition-library-search"), "cơm");
    await user.click(screen.getByTestId("nutrition-library-search-button"));

    await waitFor(() => {
      expect(searchFoods).toHaveBeenCalledWith("cơm");
    });
  });

  it("lists the foods the server returned", async () => {
    const user = userEvent.setup();
    render(<FoodLibraryScreen />);

    await user.type(await screen.findByTestId("nutrition-library-search"), "cơm");
    await user.click(screen.getByTestId("nutrition-library-search-button"));

    expect(
      await screen.findByTestId("nutrition-library-food-food-rice"),
    ).toHaveTextContent("Cơm trắng");
  });

  it("says when the search found nothing", async () => {
    searchFoods.mockResolvedValue([]);
    const user = userEvent.setup();
    render(<FoodLibraryScreen />);

    await user.type(await screen.findByTestId("nutrition-library-search"), "xyz");
    await user.click(screen.getByTestId("nutrition-library-search-button"));

    expect(await screen.findByTestId("nutrition-library-empty")).toBeInTheDocument();
  });

  it("adds a food to the meal with its typical serving", async () => {
    const user = userEvent.setup();
    render(<FoodLibraryScreen />);

    await user.type(await screen.findByTestId("nutrition-library-search"), "cơm");
    await user.click(screen.getByTestId("nutrition-library-search-button"));
    await user.click(
      await screen.findByTestId("nutrition-library-add-food-rice"),
    );

    const picked = await screen.findByTestId("nutrition-library-picked-food-rice");
    expect(picked).toHaveTextContent("Cơm trắng");
    expect(screen.getByTestId("nutrition-library-grams-food-rice")).toHaveValue(
      "180",
    );
  });

  it("changes the portion of a picked food", async () => {
    const user = userEvent.setup();
    render(<FoodLibraryScreen />);

    await user.type(await screen.findByTestId("nutrition-library-search"), "cơm");
    await user.click(screen.getByTestId("nutrition-library-search-button"));
    await user.click(
      await screen.findByTestId("nutrition-library-add-food-rice"),
    );

    const grams = screen.getByTestId("nutrition-library-grams-food-rice");
    await user.clear(grams);
    await user.type(grams, "90");

    await waitFor(() => {
      expect(screen.getByTestId("nutrition-library-grams-food-rice")).toHaveValue(
        "90",
      );
    });
  });

  it("removes a picked food", async () => {
    const user = userEvent.setup();
    render(<FoodLibraryScreen />);

    await user.type(await screen.findByTestId("nutrition-library-search"), "cơm");
    await user.click(screen.getByTestId("nutrition-library-search-button"));
    await user.click(
      await screen.findByTestId("nutrition-library-add-food-rice"),
    );
    await user.click(
      await screen.findByTestId("nutrition-library-remove-food-rice"),
    );

    await waitFor(() => {
      expect(
        screen.queryByTestId("nutrition-library-picked-food-rice"),
      ).not.toBeInTheDocument();
    });
  });

  it("sends the meal to the server with the grams of every food", async () => {
    const user = userEvent.setup();
    render(<FoodLibraryScreen />);

    await user.type(await screen.findByTestId("nutrition-library-search"), "cơm");
    await user.click(screen.getByTestId("nutrition-library-search-button"));
    await user.click(
      await screen.findByTestId("nutrition-library-add-food-rice"),
    );
    await user.click(screen.getByTestId("nutrition-library-submit"));

    await waitFor(() => {
      expect(createMeal).toHaveBeenCalledWith({
        type: "LUNCH",
        foods: [
          {
            foodId: "food-rice",
            name: "Cơm trắng",
            amount: { value: 180, unit: "GRAM" },
            grams: 180,
          },
        ],
      });
    });
  });

  it("returns to the diary once the meal is logged", async () => {
    createMeal.mockResolvedValue({ id: "meal-1" });
    const user = userEvent.setup();
    render(<FoodLibraryScreen />);

    await user.type(await screen.findByTestId("nutrition-library-search"), "cơm");
    await user.click(screen.getByTestId("nutrition-library-search-button"));
    await user.click(
      await screen.findByTestId("nutrition-library-add-food-rice"),
    );
    await user.click(screen.getByTestId("nutrition-library-submit"));

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith("/plan/nutrition");
    });
  });

  it("keeps the meal slot the user chose", async () => {
    createMeal.mockResolvedValue({ id: "meal-1" });
    const user = userEvent.setup();
    render(<FoodLibraryScreen />);

    await user.click(await screen.findByTestId("nutrition-library-slot-dinner"));
    await user.type(screen.getByTestId("nutrition-library-search"), "cơm");
    await user.click(screen.getByTestId("nutrition-library-search-button"));
    await user.click(
      await screen.findByTestId("nutrition-library-add-food-rice"),
    );
    await user.click(screen.getByTestId("nutrition-library-submit"));

    await waitFor(() => {
      expect(createMeal).toHaveBeenCalledWith(
        expect.objectContaining({ type: "DINNER" }),
      );
    });
  });

  it("shows an error when the meal cannot be logged", async () => {
    createMeal.mockRejectedValue(new Error("We couldn't log the meal."));
    const user = userEvent.setup();
    render(<FoodLibraryScreen />);

    await user.type(await screen.findByTestId("nutrition-library-search"), "cơm");
    await user.click(screen.getByTestId("nutrition-library-search-button"));
    await user.click(
      await screen.findByTestId("nutrition-library-add-food-rice"),
    );
    await user.click(screen.getByTestId("nutrition-library-submit"));

    expect(await screen.findByTestId("nutrition-library-error")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("sends an unauthenticated visitor to the login screen", async () => {
    const { ApiError } = await import("./api");
    searchFoods.mockRejectedValue(
      new ApiError("SESSION_INVALID", "Session invalid"),
    );
    const user = userEvent.setup();
    render(<FoodLibraryScreen />);

    await user.type(await screen.findByTestId("nutrition-library-search"), "cơm");
    await user.click(screen.getByTestId("nutrition-library-search-button"));

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/login");
    });
  });

  it("keeps a second copy of the same food out of the meal", async () => {
    searchFoods.mockResolvedValue([rice, egg]);
    const user = userEvent.setup();
    render(<FoodLibraryScreen />);

    await user.type(await screen.findByTestId("nutrition-library-search"), "cơm");
    await user.click(screen.getByTestId("nutrition-library-search-button"));
    await user.click(
      await screen.findByTestId("nutrition-library-add-food-rice"),
    );
    await user.click(screen.getByTestId("nutrition-library-add-food-rice"));

    expect(
      await screen.findByTestId("nutrition-library-picked-food-rice"),
    ).toBeInTheDocument();
    expect(
      screen.getAllByTestId("nutrition-library-picked-food-rice"),
    ).toHaveLength(1);
  });
});
