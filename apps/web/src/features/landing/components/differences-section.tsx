import type { TranslationKey } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";

import { Container } from "./section";

/**
 * One difference between AIVO and a generic fitness app.
 */
type Difference = {
  titleKey: TranslationKey;
  bodyKey: TranslationKey;
  checkKey: TranslationKey;
  icon: "food" | "schedule" | "camera";
};

/**
 * The three differences of the design.
 *
 * The order is the order of the story: what you eat, when you train, and how
 * you train.
 */
const DIFFERENCES: Difference[] = [
  {
    titleKey: "landing.difference1Title",
    bodyKey: "landing.difference1Body",
    checkKey: "landing.difference1Check",
    icon: "food",
  },
  {
    titleKey: "landing.difference2Title",
    bodyKey: "landing.difference2Body",
    checkKey: "landing.difference2Check",
    icon: "schedule",
  },
  {
    titleKey: "landing.difference3Title",
    bodyKey: "landing.difference3Body",
    checkKey: "landing.difference3Check",
    icon: "camera",
  },
];

/**
 * The icon of a difference.
 *
 * The icon is decorative: the title beside it already names the difference,
 * so the icon never carries information on its own.
 */
function DifferenceIcon({ icon }: { icon: Difference["icon"] }) {
  const common = "h-5 w-5";

  if (icon === "food") {
    return (
      <svg
        aria-hidden="true"
        className={common}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
      >
        <path
          d="M4 11h16M5 11a7 7 0 0 0 14 0M12 18v3"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (icon === "schedule") {
    return (
      <svg
        aria-hidden="true"
        className={common}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
      >
        <circle cx="12" cy="12" r="9" />
        <path
          d="M12 7v5l3 2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      className={common}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <rect height="14" rx="3" width="18" x="3" y="6" />
      <path d="M9 6V4h6v2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * The differences between AIVO and a generic fitness app.
 *
 * The design shows the pipeline of the data above the three cards: the real
 * life of the user goes in, the engine of AIVO reads it, and an adapted plan
 * comes out. The pipeline is the promise of the page in one line.
 */
export function DifferencesSection() {
  const { t } = useLocale();

  return (
    <section
      className="w-full border-b border-utility-highest bg-utility-lowest py-20"
      id="differences"
    >
      <Container>
        <div className="mb-12 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="text-xs font-bold tracking-wider text-[#aaaaaa] uppercase">
              {t("landing.differenceEyebrow")}
            </span>
            <h2 className="mt-1 max-w-2xl text-3xl font-bold tracking-tight text-white">
              {t("landing.differenceHeading")}
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#aaaaaa]">
            {t("landing.differenceLead")}
          </p>
        </div>

        {/*
          The pipeline of the data: the input of the user, the engine of
          AIVO, and the plan it writes. The line between them travels, so
          the diagram reads as a direction and not as three separate boxes.
        */}
        <div className="mb-10 rounded-[var(--radius-panel)] border border-utility-highest bg-utility-low p-5 lg:p-6">
          <div className="relative z-10 flex flex-col items-center justify-between gap-4 md:flex-row">
            <div className="flex w-full items-center gap-3 rounded-[var(--radius-card)] border border-utility-highest bg-utility-container px-4 py-3 md:w-auto">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[var(--radius-control)] bg-utility-high text-ember-400">
                <svg
                  aria-hidden="true"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    d="M12 21s-7-4.35-7-9a4 4 0 0 1 7-2.65A4 4 0 0 1 19 12c0 4.65-7 9-7 9z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span>
                <span className="block text-[0.6875rem] font-bold tracking-wider text-[#aaaaaa] uppercase">
                  {t("landing.inputNutrition")} · {t("landing.inputTraining")}
                </span>
                <span className="text-sm font-bold text-white">
                  {t("landing.inputAiCoachDetail")}
                </span>
              </span>
            </div>

            <div
              aria-hidden="true"
              className="hidden h-px flex-1 bg-utility-highest md:block"
            />

            <div className="flex w-full items-center gap-3 rounded-[var(--radius-card)] border border-ember-500/40 bg-utility-container px-4 py-3 md:w-auto">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[var(--radius-control)] bg-ember-500 text-white">
                <svg
                  aria-hidden="true"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    d="M12 3v4M12 17v4M5 12H3m18 0h-2M7 7l2 2m6 6 2 2m0-10-2 2M9 15l-2 2"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span>
                <span className="block text-[0.6875rem] font-bold tracking-wider text-ember-400 uppercase">
                  {t("landing.node3Label")}
                </span>
                <span className="text-sm font-bold text-white">
                  {t("landing.node3Title")}
                </span>
              </span>
            </div>

            <div
              aria-hidden="true"
              className="hidden h-px flex-1 bg-utility-highest md:block"
            />

            <div className="flex w-full items-center gap-3 rounded-[var(--radius-card)] border border-utility-highest bg-utility-container px-4 py-3 md:w-auto">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[var(--radius-control)] bg-utility-high text-ember-400">
                <svg
                  aria-hidden="true"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path d="M4 6h16M4 12h16M4 18h10" strokeLinecap="round" />
                </svg>
              </span>
              <span>
                <span className="block text-[0.6875rem] font-bold tracking-wider text-[#aaaaaa] uppercase">
                  {t("landing.node4Label")}
                </span>
                <span className="text-sm font-bold text-white">
                  {t("landing.oneAdaptivePlan")}
                </span>
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {DIFFERENCES.map((difference) => (
            <article
              className="flex flex-col justify-between rounded-[var(--radius-card)] border border-utility-highest bg-utility-low p-6 transition-colors hover:border-ember-500"
              key={difference.titleKey}
            >
              <div className="flex flex-col gap-4">
                <span className="grid h-10 w-10 place-items-center rounded-[var(--radius-control)] bg-utility-high text-ember-500">
                  <DifferenceIcon icon={difference.icon} />
                </span>
                <div>
                  <h3 className="mb-2 text-base font-bold text-white">
                    {t(difference.titleKey)}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#aaaaaa]">
                    {t(difference.bodyKey)}
                  </p>
                </div>
              </div>

              <div className="mt-6 border-t border-utility-highest pt-4">
                <p className="flex items-center justify-between gap-3 text-xs text-[#aaaaaa]">
                  <span>{t(difference.checkKey)}</span>
                  <svg
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-ember-500"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    viewBox="0 0 24 24"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path
                      d="M8 12.5l2.5 2.5L16 9.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </p>
              </div>
            </article>
          ))}
        </div>

        <p className="mt-8 text-xs leading-relaxed text-[#636565] italic">
          {t("landing.differenceDisclaimer")}
        </p>
      </Container>
    </section>
  );
}
