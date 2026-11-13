import { Reveal } from "./reveal";
import { PrimaryCta, SignInCta } from "./cta-link";
import { Container } from "./section";

/**
 * The final call to action.
 *
 * It stays deliberately plain: no second product screenshot, no extra
 * promises. The lime background is the loudest moment on the page and it is
 * spent on a single decision.
 */
export function FinalCta() {
  return (
    <section className="bg-lime py-16 lg:py-24">
      <Container>
        <Reveal>
          <div className="mx-auto max-w-[46rem] text-center">
            <h2 className="aivo-headline text-[2.25rem] leading-[1.05] font-extrabold tracking-[-0.04em] text-forest sm:text-[3rem] lg:text-[3.5rem]">
              Your plan starts with you.
            </h2>
            <p className="aivo-copy mx-auto mt-5 max-w-[42ch] text-[1.0625rem] leading-[1.7] text-forest/75">
              Tell AIVO where you are today. We&rsquo;ll help you figure out
              what comes next.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <PrimaryCta
                className="w-full rounded-full bg-forest px-8 py-4 text-center text-base font-semibold text-white transition-colors hover:bg-forest-deep sm:w-auto"
                testId="final-cta-primary"
              />
              <SignInCta className="w-full rounded-full border border-forest/25 px-8 py-4 text-center text-base font-semibold text-forest transition-colors hover:bg-forest/10 sm:w-auto" />
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
