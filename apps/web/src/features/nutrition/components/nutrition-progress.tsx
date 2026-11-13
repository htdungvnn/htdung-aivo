import type { NutritionSummary, NutritionTarget } from "@aivo/types";

/**
 * The nutrition progress of a day.
 *
 * The bars show progress toward the target, not a reward for eating less. A
 * value that goes past the target is marked as such instead of being clamped
 * away, because the user needs to see that they went over.
 */

type MacroRow = {
  label: string;
  current: number;
  target: number;
  unit: string;
};

function buildRows(
  consumed: NutritionSummary,
  target: NutritionTarget | null,
): MacroRow[] {
  if (!target) {
    return [];
  }

  return [
    {
      label: "Protein",
      current: consumed.protein,
      target: target.proteinGrams,
      unit: "g",
    },
    {
      label: "Carbs",
      current: consumed.carbohydrates,
      target: target.carbohydrateGrams,
      unit: "g",
    },
    {
      label: "Fat",
      current: consumed.fat,
      target: target.fatGrams,
      unit: "g",
    },
  ];
}

/**
 * The headline of the day: the calories consumed against the target.
 */
export function CalorieHeadline({
  consumed,
  target,
}: {
  consumed: NutritionSummary;
  target: NutritionTarget | null;
}) {
  if (!target) {
    return (
      <div data-testid="nutrition-no-target">
        <p className="text-sm font-semibold tracking-wide text-forest/70">
          TODAY
        </p>
        <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted">
          AIVO doesn&rsquo;t have a nutrition target for you yet. Finish your
          plan and it will set one.
        </p>
      </div>
    );
  }

  const ratio = target.calories === 0 ? 0 : consumed.calories / target.calories;

  return (
    <div data-testid="nutrition-calorie-headline">
      <p className="text-sm font-semibold tracking-wide text-forest/70">
        TODAY
      </p>
      <p className="mt-3 text-[3rem] leading-none font-extrabold tracking-[-0.04em] text-ink">
        {consumed.calories.toLocaleString("en-US")}
        <span className="text-[1.25rem] font-bold text-muted">
          {" "}
          / {target.calories.toLocaleString("en-US")} kcal
        </span>
      </p>
      <div
        aria-label={`${Math.round(ratio * 100)}% of your calorie target`}
        aria-valuemax={target.calories}
        aria-valuemin={0}
        aria-valuenow={consumed.calories}
        className="mt-5 h-3 w-full overflow-hidden rounded-full bg-mist"
        role="progressbar"
      >
        <div
          className={`h-full rounded-full transition-[width] ${
            ratio > 1 ? "bg-lime" : "bg-forest"
          }`}
          data-testid="nutrition-calorie-bar"
          style={{ width: `${Math.min(100, Math.round(ratio * 100))}%` }}
        />
      </div>
      {ratio > 1 ? (
        <p
          className="mt-3 text-sm text-muted"
          data-testid="nutrition-over-target"
        >
          You&rsquo;re over your calorie target. That happens — the rest of your
          day still counts.
        </p>
      ) : null}
    </div>
  );
}

/**
 * The macronutrient rows.
 */
export function MacroRows({
  consumed,
  target,
}: {
  consumed: NutritionSummary;
  target: NutritionTarget | null;
}) {
  const rows = buildRows(consumed, target);

  if (rows.length === 0) {
    return null;
  }

  return (
    <ul className="flex flex-col gap-4" data-testid="nutrition-macro-rows">
      {rows.map((row) => {
        const ratio = row.target === 0 ? 0 : row.current / row.target;

        return (
          <li key={row.label}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-semibold text-muted">
                {row.label}
              </span>
              <span className="text-[0.9375rem] font-semibold text-ink">
                {Math.round(row.current)} / {Math.round(row.target)}
                {row.unit}
              </span>
            </div>
            <div
              aria-label={`${row.label}: ${Math.round(row.current)} of ${Math.round(row.target)}${row.unit}`}
              aria-valuemax={Math.round(row.target)}
              aria-valuemin={0}
              aria-valuenow={Math.round(row.current)}
              className="mt-2 h-2 w-full overflow-hidden rounded-full bg-mist"
              role="progressbar"
            >
              <div
                className={`h-full rounded-full ${ratio > 1 ? "bg-lime" : "bg-forest/70"}`}
                style={{ width: `${Math.min(100, Math.round(ratio * 100))}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
