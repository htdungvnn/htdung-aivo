import type { MealPlan, MealPlanDay, MealPlanMeal } from "@aivo/types";
import { MEAL_TYPE_LABELS } from "@aivo/nutrition-content";

/**
 * The meal plan view.
 *
 * The plan is shown as a week of days, because a plan only makes sense when
 * the user can see the whole week and the cost of it.
 */

/** The reason why a user wants a different dish. */
export type ReplacementReason =
  | "TOO_EXPENSIVE"
  | "TOO_MUCH_COOKING"
  | "NOT_LIKED"
  | "INGREDIENTS_UNAVAILABLE"
  | "ATE_RECENTLY"
  | "SOMETHING_ELSE";

export const REPLACEMENT_REASONS: {
  value: ReplacementReason;
  label: string;
}[] = [
  { value: "TOO_EXPENSIVE", label: "Too expensive" },
  { value: "TOO_MUCH_COOKING", label: "Too much cooking" },
  { value: "NOT_LIKED", label: "I don't like it" },
  { value: "INGREDIENTS_UNAVAILABLE", label: "Can't find the ingredients" },
  { value: "ATE_RECENTLY", label: "I ate this recently" },
  { value: "SOMETHING_ELSE", label: "Something else" },
];

/**
 * A single planned meal.
 */
function PlannedMeal({
  meal,
  onReplace,
  onComplete,
  isBusy,
}: {
  meal: MealPlanMeal;
  onReplace: (meal: MealPlanMeal, reason: ReplacementReason) => void;
  onComplete: (meal: MealPlanMeal) => void;
  isBusy: boolean;
}) {
  return (
    <li
      className={`rounded-2xl border p-4 ${
        meal.completed ? "border-forest/30 bg-mist" : "border-line bg-surface"
      }`}
      data-testid={`nutrition-plan-meal-${meal.id}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-forest/70">
            {MEAL_TYPE_LABELS[meal.mealType]}
          </p>
          <p className="mt-1 text-[1.0625rem] font-semibold text-ink">
            {meal.name}
          </p>
          <p className="mt-1 text-sm text-muted">
            {meal.nutrition.calories.toLocaleString("en-US")} kcal ·{" "}
            {meal.nutrition.protein}g protein · {meal.prepMinutes} min
          </p>
        </div>
        {meal.price ? (
          <p className="shrink-0 text-sm font-semibold text-ink">
            {meal.price.amount.toLocaleString("en-US")} ₫
          </p>
        ) : null}
      </div>

      {meal.completed ? (
        <p
          className="mt-3 text-sm font-semibold text-forest"
          data-testid="nutrition-plan-done"
        >
          Logged
        </p>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            className="min-h-11 rounded-full border border-line px-4 text-sm font-semibold text-muted transition-colors hover:border-forest/40 hover:text-forest disabled:opacity-50"
            disabled={isBusy}
            onClick={() => onReplace(meal, "SOMETHING_ELSE")}
            type="button"
          >
            Swap
          </button>
          <button
            className="min-h-11 rounded-full bg-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-forest-deep disabled:opacity-50"
            disabled={isBusy}
            onClick={() => onComplete(meal)}
            type="button"
          >
            I ate this
          </button>
        </div>
      )}
    </li>
  );
}

/**
 * A single day of the plan.
 */
function PlanDay({
  day,
  onReplace,
  onComplete,
  isBusy,
}: {
  day: MealPlanDay;
  onReplace: (meal: MealPlanMeal, reason: ReplacementReason) => void;
  onComplete: (meal: MealPlanMeal) => void;
  isBusy: boolean;
}) {
  return (
    <section
      className="rounded-[1.5rem] border border-line bg-canvas p-6"
      data-testid={`nutrition-plan-day-${day.dayIndex}`}
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-[1.0625rem] font-bold text-ink">
          {day.dayIndex === 0 ? "Today" : `Day ${day.dayIndex + 1}`}
        </h2>
        <p className="text-sm text-muted">
          {day.nutrition.calories.toLocaleString("en-US")} kcal ·{" "}
          {day.estimatedCost.toLocaleString("en-US")} ₫
        </p>
      </div>

      <ul className="mt-4 flex flex-col gap-3">
        {day.meals.map((meal) => (
          <PlannedMeal
            isBusy={isBusy}
            key={meal.id}
            meal={meal}
            onComplete={onComplete}
            onReplace={onReplace}
          />
        ))}
      </ul>
    </section>
  );
}

/**
 * The full plan.
 */
export function MealPlanView({
  plan,
  onReplace,
  onComplete,
  isBusy,
}: {
  plan: MealPlan;
  onReplace: (meal: MealPlanMeal, reason: ReplacementReason) => void;
  onComplete: (meal: MealPlanMeal) => void;
  isBusy: boolean;
}) {
  return (
    <div className="flex flex-col gap-4" data-testid="nutrition-plan">
      {plan.budgetAmount ? (
        <p className="text-sm text-muted">
          Budget: {plan.budgetAmount.toLocaleString("en-US")} ₫ for the whole{" "}
          {plan.period === "WEEK" ? "week" : "day"}.
        </p>
      ) : null}

      {plan.days.map((day) => (
        <PlanDay
          day={day}
          isBusy={isBusy}
          key={day.dayIndex}
          onComplete={onComplete}
          onReplace={onReplace}
        />
      ))}
    </div>
  );
}
