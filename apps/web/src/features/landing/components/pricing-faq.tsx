import type { TranslationKey } from "@aivo/i18n";

import { Reveal } from "./reveal";
import { Container } from "./section";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The questions about the subscription.
 *
 * The questions are answered with the terms of the product: the trial comes
 * from the catalogue of the API, so the number of days is not written here.
 */
function Faq() {
  const { t } = useLocale();

  const questions: { question: TranslationKey; answer: TranslationKey }[] = [
    {
      question: "landing.faq1Question",
      answer: "landing.faq1Answer",
    },
    {
      question: "landing.faq2Question",
      answer: "landing.faq2Answer",
    },
  ];

  return (
    <div className="mx-auto max-w-3xl pt-6 border-t border-forest-800/80">
      <h3 className="mb-6 text-center text-lg font-bold text-white">
        {t("landing.faqHeading")}
      </h3>
      <div className="space-y-3">
        {questions.map((item) => (
          <div
            className="rounded-[var(--radius-card)] border border-forest-700 bg-forest-850/80 p-4 text-xs"
            key={item.question}
          >
            <div className="mb-1 font-bold text-white">
              {t(item.question)}
            </div>
            <p className="text-slate-400">{t(item.answer)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * The quick FAQ of the pricing section.
 *
 * It answers the two questions a visitor asks before paying: what the trial
 * is, and how the payment works in Vietnam.
 */
export function PricingFaq() {
  const { t } = useLocale();

  return (
    <div className="mt-16">
      <Reveal>
        <Faq />
      </Reveal>
    </div>
  );
}
