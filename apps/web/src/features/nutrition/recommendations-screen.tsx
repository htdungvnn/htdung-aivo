"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import type {
  MealRecommendation,
  MealType,
  RecommendationResponse,
} from "@aivo/types";
import { MEAL_BY_ID, MEAL_TYPE_LABELS } from "@aivo/nutrition-content";

import { ApiError, createMeal, getRecommendations } from "./api";
import { MEAL_SLOTS } from "./components/scan-flow";
import { RecommendationCard } from "./components/recommendation-card";

/**
 * The recommendation screen.
 *
 * The server knows the targets, the consumed nutrition and the preferences of
 * the user. The client only sends the filters the user chose.
 */
export function RecommendationsScreen() {
  const router = useRouter();

  const [mealType, setMealType] = useState<MealType>("LUNCH");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [maxTimeMinutes, setMaxTimeMinutes] = useState("");
  const [response, setResponse] = useState<RecommendationResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLogging, setIsLogging] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const result = await getRecommendations({
        mealType,
        ...(budgetAmount
          ? { budgetAmount: Number.parseInt(budgetAmount, 10) }
          : {}),
        ...(maxTimeMinutes
          ? { maxTimeMinutes: Number.parseInt(maxTimeMinutes, 10) }
          : {}),
      });
      setResponse(result);
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === "SESSION_INVALID") {
        router.replace("/login");
        return;
      }
      setErrorMessage(
        caught instanceof Error
          ? caught.message
          : "We couldn't find a match for you.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [budgetAmount, maxTimeMinutes, mealType, router]);

  useEffect(() => {
    void load();
  }, [load]);

  const log = useCallback(
    async (recommendation: MealRecommendation) => {
      setIsLogging(recommendation.id);
      setErrorMessage(null);

      try {
        // The recommendation is a curated meal, so its ingredients are known
        // and the diary can be written from the same shared library.
        const curated = MEAL_BY_ID.get(recommendation.id);
        if (!curated) {
          throw new Error("That suggestion is no longer available.");
        }

        await createMeal({
          type: mealType,
          foods: curated.ingredients.map((ingredient) => ({
            foodId: ingredient.food.id,
            name: ingredient.food.name,
            amount: { value: ingredient.grams, unit: "GRAM" },
            grams: ingredient.grams,
          })),
        });
        router.push("/nutrition");
      } catch (caught) {
        setErrorMessage(
          caught instanceof Error
            ? caught.message
            : "We couldn't log that meal.",
        );
      } finally {
        setIsLogging(null);
      }
    },
    [mealType, router],
  );

  return (
    <main className="min-h-screen bg-canvas px-6 py-10 text-ink">
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
          What should I eat?
        </h1>

        <section className="rounded-[1.75rem] border border-line bg-surface p-6">
          <fieldset>
            <legend className="text-sm font-semibold text-muted">Meal</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {MEAL_SLOTS.map((slot) => (
                <button
                  aria-pressed={mealType === slot}
                  className={`min-h-12 rounded-xl border px-5 text-[0.9375rem] font-semibold transition-colors ${
                    mealType === slot
                      ? "border-forest bg-mist text-forest"
                      : "border-line bg-surface text-muted hover:border-forest/40"
                  }`}
                  data-testid={`nutrition-recommendation-slot-${slot.toLowerCase()}`}
                  key={slot}
                  onClick={() => setMealType(slot)}
                  type="button"
                >
                  {MEAL_TYPE_LABELS[slot]}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-semibold text-muted">
                Budget (₫)
              </span>
              <input
                className="mt-2 min-h-12 w-full rounded-xl border border-line bg-canvas px-4 text-base text-ink outline-none focus:border-forest"
                data-testid="nutrition-recommendation-budget"
                inputMode="numeric"
                onChange={(event) =>
                  setBudgetAmount(event.target.value.replace(/\D/g, ""))
                }
                placeholder="30000"
                type="text"
                value={budgetAmount}
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-muted">
                Max prep time (min)
              </span>
              <input
                className="mt-2 min-h-12 w-full rounded-xl border border-line bg-canvas px-4 text-base text-ink outline-none focus:border-forest"
                data-testid="nutrition-recommendation-time"
                inputMode="numeric"
                onChange={(event) =>
                  setMaxTimeMinutes(event.target.value.replace(/\D/g, ""))
                }
                placeholder="20"
                type="text"
                value={maxTimeMinutes}
              />
            </label>
          </div>
        </section>

        {response ? (
          <section className="rounded-[1.75rem] border border-line bg-mist p-6">
            <p className="text-sm font-semibold text-forest/70">
              LEFT FOR TODAY
            </p>
            <p className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-forest">
              {response.remaining.calories.toLocaleString("en-US")} kcal
            </p>
            <p className="mt-1 text-[0.9375rem] text-forest/70">
              {response.remaining.protein}g protein left
            </p>
          </section>
        ) : null}

        {isLoading ? (
          <p className="text-sm text-muted">Finding a good match...</p>
        ) : response && response.infeasible ? (
          <p
            className="rounded-[1.75rem] border border-line bg-surface p-6 text-[1.0625rem] leading-relaxed text-muted"
            data-testid="nutrition-recommendation-empty"
          >
            {response.notice}
          </p>
        ) : (
          <ul
            className="flex flex-col gap-4"
            data-testid="nutrition-recommendation-list"
          >
            {response?.recommendations.map((recommendation) => (
              <RecommendationCard
                key={recommendation.id}
                onChoose={(entry) => void log(entry)}
                recommendation={recommendation}
              />
            ))}
          </ul>
        )}

        {errorMessage ? (
          <p className="text-sm text-danger" role="alert">
            {errorMessage}
          </p>
        ) : null}
      </div>
    </main>
  );
}
