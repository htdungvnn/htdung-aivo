import { Reveal } from "./reveal";
import { SectionHeader } from "./section-header";
import { Container } from "./section";

const STEPS = [
  {
    title: "Tell AIVO about you",
    body: "Your goals, your lifestyle, your level, your food preferences.",
    items: ["Goals", "Lifestyle", "Fitness level", "Food preferences"],
  },
  {
    title: "Get your plan",
    body: "One plan that covers what you eat, how you train and what you aim for each day.",
    items: ["Nutrition", "Workouts", "Daily targets", "Healthy habits"],
  },
  {
    title: "AIVO adapts",
    body: "As your progress, consistency and goals change, the plan changes with you.",
    items: ["Progress", "Consistency", "Feedback", "Changing goals"],
  },
] as const;

/**
 * How AIVO works.
 *
 * Three steps, one direction. The numbering is meaningful here because the
 * steps really are a sequence.
 */
export function HowItWorks() {
  return (
    <section className="py-16 lg:py-24" id="how-it-works">
      <Container>
        <SectionHeader
          eyebrow="How it works"
          heading="Less guessing. More adapting."
          lead="AIVO turns your goals, lifestyle and daily progress into a plan that evolves with you."
        />

        <ol className="mt-12 grid gap-5 lg:grid-cols-3">
          {STEPS.map((step, index) => (
            <Reveal as="li" delay={index * 90} key={step.title}>
              <div className="relative flex h-full flex-col rounded-[var(--radius-card)] border border-line bg-surface p-7 shadow-[var(--shadow-lift)]">
                <span className="text-[0.9375rem] font-bold text-forest/70 tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 text-xl leading-[1.25] font-bold tracking-[-0.02em] text-ink">
                  {step.title}
                </h3>
                <p className="mt-3 text-[0.9375rem] leading-[1.65] text-muted">
                  {step.body}
                </p>

                <ul className="mt-6 flex flex-wrap gap-2">
                  {step.items.map((item) => (
                    <li
                      className="rounded-full bg-mist px-3 py-1.5 text-[0.8125rem] font-medium text-forest"
                      key={item}
                    >
                      {item}
                    </li>
                  ))}
                </ul>

                {index < STEPS.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="absolute -right-2.5 top-1/2 hidden h-5 w-5 -translate-y-1/2 rotate-45 border-r border-t border-line bg-surface lg:block"
                  />
                ) : null}
              </div>
            </Reveal>
          ))}
        </ol>
      </Container>
    </section>
  );
}
