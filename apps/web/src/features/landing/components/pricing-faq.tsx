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
    <div className="mx-auto max-w-3xl border-t border-utility-highest pt-6">
      <h3 className="mb-6 text-center text-lg font-bold text-white">
        {t("landing.faqHeading")}
      </h3>
      <div className="space-y-3">
        {questions.map((item) => (
          <div
            className="rounded-[var(--radius-card)] border border-utility-highest bg-utility-low p-4 text-xs"
            key={item.question}
          >
            <div className="mb-1 font-bold text-white">
              {t(item.question)}
            </div>
            <p className="text-[#aaaaaa]">{t(item.answer)}</p>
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
