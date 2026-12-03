import type { TranslationKey } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";

import { Container } from "./section";

/**
 * One feature of the showcase.
 *
 * A feature is a card with a picture, a title, a body and, where the
 * feature has one, a small demonstration of what it does. The demonstration
 * is an illustration, so the section says so once, at the end.
 */
type Feature = {
  titleKey: TranslationKey;
  bodyKey: TranslationKey;
  image: string;
  imageAltKey: TranslationKey;
  kind: "food" | "coach" | "camera" | "schedule";
};

/**
 * The four features of the design.
 */
const FEATURES: Feature[] = [
  {
    titleKey: "landing.showcase1Title",
    bodyKey: "landing.showcase1Body",
    image: "/landing-clean/vietnam-dish.jpg",
    imageAltKey: "landing.showcase1Alt",
    kind: "food",
  },
  {
    titleKey: "landing.showcase2Title",
    bodyKey: "landing.showcase2Body",
    image: "/landing-clean/vietnam-meal-prep.jpg",
    imageAltKey: "landing.showcase1Alt",
    kind: "coach",
  },
  {
    titleKey: "landing.showcase3Title",
    bodyKey: "landing.showcase3Body",
    image: "/landing-clean/squat-anatomy.jpg",
    imageAltKey: "landing.showcase3Alt",
    kind: "camera",
  },
  {
    titleKey: "landing.showcase4Title",
    bodyKey: "landing.showcase4Body",
    image: "/landing-clean/spring-rolls.jpg",
    imageAltKey: "landing.showcase1Alt",
    kind: "schedule",
  },
];

/**
 * The demonstration of the food scanning.
 *
 * The macros are written next to the bars, so the bar never carries a
 * meaning on its own.
 */
function FoodDemo() {
  const { t } = useLocale();

  const macros = [
    { label: t("landing.showcaseMacroCalories"), value: "485", share: 72 },
    { label: t("landing.showcaseMacroProtein"), value: "28 g", share: 64 },
    { label: t("landing.showcaseMacroCarbs"), value: "62 g", share: 48 },
    { label: t("landing.showcaseMacroFat"), value: "12 g", share: 24 },
  ];

  return (
    <div className="rounded-[var(--radius-card)] border border-utility-highest bg-utility-container p-4">
      <ul className="space-y-2.5">
        {macros.map((macro) => (
          <li key={macro.label}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-[0.6875rem]">
              <span className="text-[#aaaaaa]">{macro.label}</span>
              <span className="font-bold text-white tabular-nums">
                {macro.value}
              </span>
            </div>
            <div
              aria-hidden="true"
              className="h-1 w-full overflow-hidden rounded-full bg-utility-high"
            >
              <div
                className="h-full rounded-full bg-ember-500"
                style={{ width: `${macro.share}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The demonstration of the coach.
 */
function CoachDemo() {
  const { t } = useLocale();

  return (
    <div className="rounded-[var(--radius-card)] border border-utility-highest bg-utility-container p-4">
      <div className="flex flex-col gap-2.5">
        <p className="max-w-[85%] rounded-[var(--radius-control)] bg-utility-high px-3 py-2 text-xs leading-snug text-white">
          {t("landing.userMessage")}
        </p>
        <p className="ml-auto max-w-[90%] rounded-[var(--radius-control)] bg-ember-500 px-3 py-2 text-xs leading-snug font-medium text-white">
          {t("landing.aivoMessage")}
        </p>
      </div>
    </div>
  );
}

/**
 * The demonstration of the camera.
 */
function CameraDemo() {
  const { t } = useLocale();

  return (
    <div className="rounded-[var(--radius-card)] border border-utility-highest bg-utility-container p-4">
      <ul className="space-y-2 text-xs">
        <li className="flex items-center gap-2 text-white">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-utility-success"
          />
          {t("landing.showcase3Title")}
        </li>
        <li className="flex items-center gap-2 text-white">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-ember-500"
          />
          {t("landing.difference3Check")}
        </li>
      </ul>
    </div>
  );
}

/**
 * The demonstration of the adaptive schedule.
 */
function ScheduleDemo() {
  const { t } = useLocale();

  return (
    <div className="rounded-[var(--radius-card)] border border-utility-highest bg-utility-container p-4">
      <ul className="space-y-2.5">
        {[
          { time: "06:30", label: t("landing.todaysWorkout") },
          { time: "12:30", label: t("landing.addMeal") },
          { time: "18:00", label: t("landing.todaysPlan") },
        ].map((slot) => (
          <li
            className="flex items-center gap-3 text-xs"
            key={slot.time}
          >
            <span className="font-bold text-ember-400 tabular-nums">
              {slot.time}
            </span>
            <span className="text-white">{slot.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The demonstration that belongs to a feature.
 */
function FeatureDemo({ kind }: { kind: Feature["kind"] }) {
  if (kind === "food") {
    return <FoodDemo />;
  }

  if (kind === "coach") {
    return <CoachDemo />;
  }

  if (kind === "camera") {
    return <CameraDemo />;
  }

  return <ScheduleDemo />;
}

/**
 * The showcase of the features.
 *
 * The section shows the four features of the design. The picture of a card
 * is a photograph of the subject, and the demonstration underneath it is
 * built from the same copy of the product, so the visitor reads a real
 * surface and not a mockup of a mockup.
 */
export function ShowcaseSection() {
  const { t } = useLocale();

  return (
    <section
      className="w-full border-b border-utility-highest bg-utility-low py-20"
      id="features"
    >
      <Container>
        <div className="mb-12 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="text-xs font-bold tracking-wider text-ember-400 uppercase">
              {t("landing.showcaseEyebrow")}
            </span>
            <h2 className="mt-1 max-w-2xl text-3xl font-bold tracking-tight text-white">
              {t("landing.showcaseHeading")}
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#aaaaaa]">
            {t("landing.showcaseLead")}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {FEATURES.map((feature) => (
            <article
              className="flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-utility-highest bg-utility-lowest transition-colors hover:border-ember-500"
              key={feature.titleKey}
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-utility-container">
                {/* The picture is decorative next to its caption in the body. */}
                <img
                  alt={t(feature.imageAltKey)}
                  className="h-full w-full object-cover opacity-85"
                  loading="lazy"
                  src={feature.image}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-utility-lowest via-utility-lowest/30 to-transparent"
                />
              </div>

              <div className="flex flex-1 flex-col gap-4 p-6">
                <div>
                  <h3 className="mb-2 text-base font-bold text-white">
                    {t(feature.titleKey)}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#aaaaaa]">
                    {t(feature.bodyKey)}
                  </p>
                </div>

                <div className="mt-auto">
                  <FeatureDemo kind={feature.kind} />
                </div>
              </div>
            </article>
          ))}
        </div>

        <p className="mt-8 text-xs leading-relaxed text-[#636565] italic">
          {t("landing.cleanHeroPreviewNote")}
        </p>
      </Container>
    </section>
  );
}
