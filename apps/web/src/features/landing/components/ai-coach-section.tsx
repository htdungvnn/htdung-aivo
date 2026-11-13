import { Reveal } from "./reveal";
import { SectionHeader } from "./section-header";
import { Container } from "./section";

const ADJUSTMENTS: ReadonlyArray<{
  label: string;
  before: string;
  after: string;
  kept?: boolean;
}> = [
  { label: "Workout", before: "45 min", after: "30 min" },
  { label: "Intensity", before: "Medium", after: "Light" },
  { label: "Protein", before: "120g", after: "120g", kept: true },
];

/**
 * The AI Coach section.
 *
 * This is the section that separates AIVO from a generic chatbot, so the
 * conversation is shown next to the concrete changes the coach made. The
 * contrast between a generic assistant and AIVO is the argument itself.
 */
export function AiCoachSection() {
  return (
    <section className="bg-forest py-16 lg:py-24" id="ai-coach">
      <Container>
        <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] lg:gap-16">
          <div className="lg:sticky lg:top-28">
            <SectionHeader
              eyebrow="AI Coach"
              heading="An AI coach that knows your plan."
              lead="Not another chatbot. AIVO understands your goals, nutrition, training and progress before answering."
              tone="dark"
            />

            <Reveal className="mt-9">
              <dl className="space-y-3">
                <div className="rounded-[var(--radius-card)] border border-white/12 bg-white/5 p-5">
                  <dt className="text-[0.9375rem] font-semibold text-white/70">
                    A generic assistant
                  </dt>
                  <dd className="mt-2 text-[0.9375rem] leading-[1.6] text-white/80">
                    &ldquo;Here is some health advice.&rdquo;
                  </dd>
                </div>
                <div className="rounded-[var(--radius-card)] border border-lime/35 bg-lime/10 p-5">
                  <dt className="text-[0.9375rem] font-semibold text-lime-soft">
                    AIVO
                  </dt>
                  <dd className="mt-2 text-[0.9375rem] leading-[1.6] font-medium text-white">
                    &ldquo;Based on your plan and progress, here is what
                    we&rsquo;re changing today.&rdquo;
                  </dd>
                </div>
              </dl>
            </Reveal>
          </div>

          <Reveal delay={120}>
            <div className="rounded-[var(--radius-panel)] border border-white/12 bg-white/[0.06] p-5 shadow-[var(--shadow-panel)] sm:p-7">
              <div className="flex items-center gap-2.5 border-b border-white/10 pb-5">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-lime">
                  <svg
                    aria-hidden="true"
                    fill="none"
                    height="16"
                    viewBox="0 0 18 18"
                    width="16"
                  >
                    <path
                      d="M3.5 12.5c2.6 0 3.4-3.4 5.2-4.9 1.5-1.2 3.4-1.3 5.3-1.4"
                      stroke="var(--color-forest)"
                      strokeLinecap="round"
                      strokeWidth="2"
                    />
                    <circle
                      cx="3.5"
                      cy="12.5"
                      fill="var(--color-forest)"
                      r="1.6"
                    />
                    <circle
                      cx="14"
                      cy="6.2"
                      fill="var(--color-forest)"
                      r="1.6"
                    />
                  </svg>
                </span>
                <p className="text-sm font-semibold text-white">AIVO Coach</p>
              </div>

              <div className="mt-6 space-y-5">
                <div className="max-w-[85%]">
                  <p className="text-[0.8125rem] font-semibold text-white/70">
                    You
                  </p>
                  <p className="mt-2 rounded-2xl rounded-tl-sm bg-white/10 px-4 py-3 text-[0.9375rem] leading-[1.6] text-white/90">
                    I don&apos;t have much energy today.
                  </p>
                </div>

                <div className="ml-auto max-w-[92%]">
                  <p className="text-right text-[0.8125rem] font-semibold text-lime">
                    AIVO
                  </p>
                  <p className="mt-2 rounded-2xl rounded-tr-sm bg-lime px-4 py-3 text-[0.9375rem] leading-[1.6] font-medium text-forest">
                    Let&rsquo;s make today lighter. I&rsquo;ve reduced your
                    workout volume while keeping your nutrition target on track.
                  </p>
                </div>
              </div>

              <div className="mt-7 rounded-[var(--radius-card)] border border-white/12 bg-forest-deep/60 p-5">
                <p className="text-[0.8125rem] font-semibold text-white/75">
                  Today&apos;s adjustments
                </p>
                <dl className="mt-4 space-y-3">
                  {ADJUSTMENTS.map((adjustment) => (
                    <div
                      className="flex items-baseline justify-between gap-4"
                      key={adjustment.label}
                    >
                      <dt className="text-[0.9375rem] font-medium text-white/85">
                        {adjustment.label}
                      </dt>
                      <dd className="flex items-baseline gap-2 text-[0.9375rem] tabular-nums">
                        <span
                          className={
                            adjustment.kept
                              ? "text-white/60"
                              : "text-white/60 line-through"
                          }
                        >
                          {adjustment.before}
                        </span>
                        <span aria-hidden="true" className="text-lime-soft">
                          &rarr;
                        </span>
                        <span className="font-bold text-lime-soft">
                          {adjustment.after}
                        </span>
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
