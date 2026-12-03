import { useLocale } from "@/src/features/settings/locale-provider";

import { PrimaryCta } from "./cta-link";
import { Container } from "./section";

/**
 * The closing banner of the landing page.
 *
 * The banner states what the visitor gets and asks for the one action that
 * starts it. It carries no store badge and no download code: the mobile app
 * is not published yet, so the banner offers the web app, which works today.
 */
export function DownloadBanner() {
  const { t } = useLocale();

  return (
    <section
      className="w-full border-b border-utility-highest bg-utility-lowest py-20"
      id="download"
    >
      <Container>
        <div className="relative overflow-hidden rounded-[var(--radius-panel)] border border-utility-highest bg-utility-low px-6 py-14 text-center sm:px-12">
          {/*
            The photo of the training sits behind the banner, under a wash
            that keeps the text readable.
          */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-cover bg-center opacity-30"
            style={{
              backgroundImage: "url('/landing-clean/hero-gym.jpg')",
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-utility-low via-utility-low/90 to-utility-low"
          />

          <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-5">
            <span className="text-xs font-bold tracking-wider text-ember-400 uppercase">
              {t("landing.downloadEyebrow")}
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {t("landing.downloadHeading")}
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-[#c4c7c8] sm:text-base">
              {t("landing.downloadBody")}
            </p>

            <PrimaryCta
              className="inline-flex items-center justify-center rounded-[var(--radius-control)] bg-ember-500 px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-ember-400"
              label={t("landing.downloadCta")}
              testId="download-cta"
            />

            <p className="max-w-lg text-xs leading-relaxed text-[#aaaaaa]">
              {t("landing.downloadNote")}
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}
