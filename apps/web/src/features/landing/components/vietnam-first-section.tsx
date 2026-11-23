"use client";

import { FOODS, scaleToGrams } from "@aivo/nutrition-content";

import { Reveal } from "./reveal";
import { Container } from "./section";
import { GlassCard } from "./landing-primitives";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The dishes of the library that the section shows.
 *
 * The names are the ids of the curated library, so the nutrition of a dish
 * is read from the same source the app reads: the page never writes a
 * calorie count of its own.
 */
const FEATURED = "pho-beef";
const DISHES = ["broken-rice", "banh-mi", "bun-bo-hue"] as const;

/**
 * The nutrition of one dish, for a typical serving.
 */
function nutritionOf(id: string) {
  const food = FOODS.find((candidate) => candidate.id === id);

  if (!food) {
    return null;
  }

  return {
    food,
    serving: scaleToGrams(food.per100g, food.typicalServingGrams),
  };
}

/**
 * The Vietnamese food section.
 *
 * The section shows the local dishes with the nutrition the app itself
 * reads, and it links to the public calorie pages of the library. The number
 * of dishes is the real size of the library, so the page never promises a
 * database that is not built.
 */
export function VietnamFirstSection() {
  const { t } = useLocale();

  const featured = nutritionOf(FEATURED);
  const dishes = DISHES.map(nutritionOf).filter(
    (dish): dish is NonNullable<typeof dish> => dish !== null,
  );
  const librarySize = FOODS.length;

  return (
    <section
      className="scroll-mt-24 border-b border-forest-800 bg-forest-850 py-20"
      id="vietnam-food"
    >
      <Container>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <span className="block text-xs font-bold tracking-wider text-mint-400 uppercase">
              {t("landing.vietnamFirstEyebrow")}
            </span>
            <h2 className="text-3xl leading-tight font-black tracking-tight text-white sm:text-4xl">
              {t("landing.vietnamFirstHeadingLine1")}
              <br />
              {t("landing.vietnamFirstHeadingLine2")}
            </h2>
            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              {t("landing.vietnamFirstLead")}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <span className="rounded-full border border-forest-700 bg-forest-800 px-3 py-1 text-xs font-bold text-mint-400">
                ⚡ {t("landing.vietnamFirstDishCount", { count: librarySize })}
              </span>
              <span className="rounded-full border border-forest-700 bg-forest-800 px-3 py-1 text-xs font-medium text-slate-300">
                🍜 {t("landing.vietnamFirstThreeRegions")}
              </span>
            </div>

            <div className="pt-2">
              <a
                className="group inline-flex items-center gap-2 text-sm font-bold text-mint-400 hover:text-mint-300"
                href="/calo"
              >
                {t("landing.vietnamFirstLink")}
                <span
                  aria-hidden="true"
                  className="transition-transform group-hover:translate-x-1"
                >
                  →
                </span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
              {/* The dish the scanner reads. */}
              <GlassCard className="group relative overflow-hidden border-forest-600 p-3 sm:col-span-7">
                <div className="relative h-64 overflow-hidden rounded-[var(--radius-card)] sm:h-72">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    alt={t("landing.scanImageAlt")}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    src="/landing/scan-phobo.jpg"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-950/90 via-transparent to-transparent" />

                  {/* The brackets of the scanner. */}
                  <div aria-hidden="true" className="pointer-events-none absolute inset-6">
                    <div className="absolute top-0 left-0 h-6 w-6 border-t-2 border-l-2 border-mint-400" />
                    <div className="absolute top-0 right-0 h-6 w-6 border-t-2 border-r-2 border-mint-400" />
                    <div className="absolute bottom-0 left-0 h-6 w-6 border-b-2 border-l-2 border-mint-400" />
                    <div className="absolute bottom-0 right-0 h-6 w-6 border-b-2 border-r-2 border-mint-400" />
                  </div>

                  {/* What the scan reads. */}
                  <div className="absolute right-4 bottom-4 left-4 flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-mint-500/40 bg-forest-900/80 p-3 backdrop-blur-md">
                    {featured ? (
                      <>
                        <div>
                          <p className="flex items-center gap-1 text-[0.6875rem] font-semibold text-mint-400">
                            <span aria-hidden="true">🍜</span>
                            {featured.food.name}
                          </p>
                          <p className="text-lg font-black text-white tabular-nums">
                            ~{Math.round(featured.serving.calories)} kcal
                          </p>
                        </div>
                        <div className="text-right text-[0.625rem] text-slate-400">
                          {t("landing.scanServingLabel")}
                          <br />
                          <span className="text-slate-500">
                            {t("landing.scanServingGrams", {
                              grams: featured.food.typicalServingGrams,
                            })}
                          </span>
                        </div>
                      </>
                    ) : null}
                  </div>
                </div>
              </GlassCard>

              {/* The other dishes of the library. */}
              <div className="grid grid-cols-2 gap-3 sm:col-span-5">
                {dishes.map((dish) => (
                  <GlassCard
                    className="overflow-hidden border-forest-700 transition hover:border-mint-500/40"
                    hover
                    key={dish.food.id}
                  >
                    <div className="relative h-24 overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        alt={dish.food.name}
                        className="h-full w-full object-cover"
                        src={`/landing/dish-${dish.food.id}.jpg`}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-forest-950/80 to-transparent" />
                      <span className="absolute bottom-1.5 left-2 text-[0.6875rem] font-bold text-white">
                        {dish.food.name}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-2 text-[0.625rem] text-slate-400">
                      <span className="tabular-nums">
                        ~{Math.round(dish.serving.calories)} kcal
                      </span>
                      <span className="font-semibold text-mint-400">
                        {Math.round(dish.serving.protein)}g {t("landing.proteinShort")}
                      </span>
                    </div>
                  </GlassCard>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
