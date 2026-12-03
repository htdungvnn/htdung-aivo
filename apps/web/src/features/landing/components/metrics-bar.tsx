import { FOODS } from "@aivo/nutrition-content";
import { EXERCISE_CATALOGUE } from "@aivo/coach-content";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The metrics bar of the landing page.
 *
 * Every number of the bar is a fact of the product, read from the packages
 * that own it: the size of the Vietnamese food library comes from
 * `@aivo/nutrition-content` and the size of the exercise catalogue from
 * `@aivo/coach-content`. The page never writes a number of its own, so a
 * number can never drift from the thing it counts.
 */
export function MetricsBar() {
  const { t } = useLocale();

  const metrics = [
    {
      value: String(FOODS.length),
      label: t("landing.metricDishesLabel"),
    },
    {
      value: String(Object.keys(EXERCISE_CATALOGUE).length),
      label: t("landing.metricExercisesLabel"),
    },
    {
      value: t("landing.metricRegionsValue"),
      label: t("landing.metricRegionsLabel"),
    },
  ];

  return (
    <section className="w-full border-b border-utility-highest bg-utility-low py-10">
      <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8">
        <div className="grid grid-cols-2 gap-6 text-center md:grid-cols-3">
          {metrics.map((metric) => (
            <div className="flex flex-col items-center gap-1" key={metric.label}>
              <span className="text-3xl font-bold text-white tabular-nums">
                {metric.value}
              </span>
              <span className="text-xs text-[#aaaaaa]">{metric.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
