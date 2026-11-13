import { Reveal } from "./reveal";
import { SectionHeader } from "./section-header";
import { Container } from "./section";

const MACROS = [
  { label: "Protein", current: 92, target: 120, unit: "g" },
  { label: "Carbs", current: 154, target: 210, unit: "g" },
  { label: "Fat", current: 44, target: 60, unit: "g" },
] as const;

/**
 * Nutrition and training.
 *
 * The two cards sit side by side and are connected by a line, because the
 * point of the section is that they are connected. Nothing in AIVO is
 * optimised in isolation.
 */
export function NutritionTrainingSection() {
  return (
    <section className="py-16 lg:py-24">
      <Container>
        <SectionHeader
          eyebrow="Nutrition + training"
          heading="Built to work together."
          lead={
            <>
              Your meals shouldn&rsquo;t ignore your training. Your training
              shouldn&rsquo;t ignore your recovery. AIVO keeps the whole plan
              connected.
            </>
          }
        />

        <Reveal className="mt-12">
          <div className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-6">
            <article className="flex flex-col rounded-[var(--radius-panel)] border border-line bg-surface p-7 shadow-[var(--shadow-lift)]">
              <p className="text-[0.9375rem] font-semibold text-forest/70">
                Nutrition
              </p>

              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-[2rem] leading-none font-extrabold tracking-[-0.03em] text-ink tabular-nums">
                  1,420
                </span>
                <span className="text-base font-medium text-muted tabular-nums">
                  / 1,840 kcal
                </span>
              </div>

              <div
                aria-hidden="true"
                className="mt-4 h-2.5 overflow-hidden rounded-full bg-mist"
              >
                <div className="h-full w-[77%] rounded-full bg-forest" />
              </div>

              <dl className="mt-7 space-y-3.5">
                {MACROS.map((macro) => (
                  <div
                    className="flex items-baseline justify-between gap-4"
                    key={macro.label}
                  >
                    <dt className="text-[0.9375rem] text-muted">
                      {macro.label}
                    </dt>
                    <dd className="text-[0.9375rem] font-semibold text-ink tabular-nums">
                      {macro.current} / {macro.target}
                      {macro.unit}
                    </dd>
                  </div>
                ))}
              </dl>

              <span className="mt-7 inline-flex w-fit items-center gap-2 rounded-full border border-line px-4 py-2 text-[0.875rem] font-semibold text-forest">
                <span aria-hidden="true" className="text-base leading-none">
                  +
                </span>
                Add meal
              </span>
            </article>

            <div
              aria-hidden="true"
              className="flex items-center justify-center lg:flex-col"
            >
              <span className="h-px w-12 bg-line lg:h-12 lg:w-px" />
              <span className="my-2 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-canvas text-sm text-forest">
                &#8646;
              </span>
              <span className="h-px w-12 bg-line lg:h-12 lg:w-px" />
            </div>

            <article className="flex flex-col rounded-[var(--radius-panel)] border border-line bg-surface p-7 shadow-[var(--shadow-lift)]">
              <p className="text-[0.9375rem] font-semibold text-forest/70">
                Today&apos;s workout
              </p>

              <h3 className="mt-4 text-[1.75rem] leading-tight font-extrabold tracking-[-0.03em] text-ink">
                Upper body
              </h3>

              <dl className="mt-5 space-y-2.5">
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-[0.9375rem] text-muted">Exercises</dt>
                  <dd className="text-[0.9375rem] font-semibold text-ink">7</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-[0.9375rem] text-muted">Duration</dt>
                  <dd className="text-[0.9375rem] font-semibold text-ink">
                    ~42 min
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-[0.9375rem] text-muted">Intensity</dt>
                  <dd className="text-[0.9375rem] font-semibold text-ink">
                    Medium
                  </dd>
                </div>
              </dl>

              <span className="mt-7 inline-flex w-fit items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-[0.9375rem] font-semibold text-white">
                Start workout
              </span>
            </article>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
