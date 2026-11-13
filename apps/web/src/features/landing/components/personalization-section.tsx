import { Reveal } from "./reveal";
import { SectionHeader } from "./section-header";
import { Container } from "./section";

const SIGNALS = [
  { label: "Goal", value: "Lose fat" },
  { label: "Workout", value: "Gym" },
  { label: "Schedule", value: "4 days / week" },
  { label: "Time", value: "45 minutes" },
  { label: "Food", value: "Vietnamese" },
  { label: "Experience", value: "Intermediate" },
  { label: "Sleep", value: "~7 hours" },
] as const;

/**
 * Personalization.
 *
 * The signals are shown as the inputs AIVO actually collects, so a visitor
 * can recognise their own situation in the list. The panel that follows is
 * the result those inputs produce.
 */
export function PersonalizationSection() {
  return (
    <section className="overflow-hidden py-16 lg:py-24">
      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <SectionHeader
              eyebrow="Personalization"
              heading={
                <>
                  Not a plan for &ldquo;people like you.&rdquo; A plan for you.
                </>
              }
              lead="AIVO builds around your actual goals, schedule, preferences and experience."
            />

            <Reveal className="mt-9">
              <dl className="grid gap-3 sm:grid-cols-2">
                {SIGNALS.map((signal) => (
                  <div
                    className="flex items-baseline justify-between gap-4 rounded-xl border border-line bg-surface px-4 py-3"
                    key={signal.label}
                  >
                    <dt className="text-[0.8125rem] font-medium text-muted">
                      {signal.label}
                    </dt>
                    <dd className="text-[0.9375rem] font-semibold text-ink">
                      {signal.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>

          <Reveal delay={120} className="relative">
            <div
              aria-hidden="true"
              className="absolute -inset-6 -z-10 rounded-[3rem] bg-[radial-gradient(55%_55%_at_50%_50%,rgba(183,243,74,0.25),transparent_70%)]"
            />
            <div className="rounded-[var(--radius-panel)] border border-forest/20 bg-surface p-8 text-center shadow-[var(--shadow-panel)] sm:p-10">
              <p className="text-[0.9375rem] font-semibold text-forest/70">
                Your AIVO plan
              </p>
              <p className="aivo-headline mt-4 text-[1.75rem] leading-[1.2] font-extrabold tracking-[-0.03em] text-ink sm:text-[2.25rem]">
                Built around you
              </p>
              <p className="mx-auto mt-4 max-w-[30ch] text-[0.9375rem] leading-[1.7] text-muted">
                Every one of those answers changes the plan. Change one, and the
                plan changes with it.
              </p>

              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                {["Nutrition", "Training", "Habits"].map((item) => (
                  <p
                    className="rounded-xl bg-mist px-4 py-3 text-[0.875rem] font-semibold text-forest"
                    key={item}
                  >
                    {item}
                  </p>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
