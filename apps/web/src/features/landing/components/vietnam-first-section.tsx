import { Reveal } from "./reveal";
import { SectionHeader } from "./section-header";
import { Container } from "./section";

const MEALS = [
  {
    dish: "Phở bò",
    detail: "Broth, herbs and a portion size that changes every time",
  },
  {
    dish: "Cơm tấm",
    detail: "Broken rice, grilled pork and a plate of vegetables",
  },
  {
    dish: "Bánh mì",
    detail: "A sandwich that could be a third of your day's calories",
  },
  { dish: "Bún bò", detail: "Noodles, meatballs and a bowl of broth" },
  { dish: "Cơm nhà", detail: "Home-cooked rice with whatever the family ate" },
] as const;

/**
 * Vietnam-first.
 *
 * The section states the product direction without claiming a nutrition
 * database that does not exist yet. What it does claim is concrete: these
 * are the meals that make generic tracking apps give up, and AIVO is being
 * built to handle them.
 */
export function VietnamFirstSection() {
  return (
    <section className="bg-surface py-16 lg:py-24">
      <Container>
        <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
          <div className="lg:sticky lg:top-28">
            <SectionHeader
              eyebrow="Vietnam-first"
              heading="Built for your real life. And your real food."
              lead="Health tracking shouldn&rsquo;t become useless the moment you eat Vietnamese food."
            />

            <Reveal className="mt-6">
              <p className="max-w-[44ch] text-[0.9375rem] leading-[1.7] text-muted">
                Most apps stop at a generic food database. AIVO is being built
                around the meals people in Vietnam actually eat, and the
                schedules, budgets and goals they actually have.
              </p>
            </Reveal>
          </div>

          <Reveal delay={120}>
            <ul className="grid gap-3">
              {MEALS.map((meal, index) => (
                <li
                  className={`flex flex-col gap-1 rounded-[var(--radius-card)] border px-6 py-5 sm:flex-row sm:items-baseline sm:gap-6 ${
                    index === 0
                      ? "border-forest/25 bg-forest text-white"
                      : "border-line bg-canvas text-ink"
                  }`}
                  key={meal.dish}
                >
                  <p className="shrink-0 text-lg font-bold tracking-[-0.02em] sm:w-32">
                    {meal.dish}
                  </p>
                  <p
                    className={`text-[0.9375rem] leading-[1.6] ${
                      index === 0 ? "text-white/80" : "text-muted"
                    }`}
                  >
                    {meal.detail}
                  </p>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
