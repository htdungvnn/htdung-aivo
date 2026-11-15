import { Button } from "./button";

export type ErrorStateProps = {
  title: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
  /**
   * The level of the heading of the title.
   *
   * A state that replaces the whole screen — the failure of a dashboard, for
   * instance — opens level one, because it is the only heading of the page.
   * A state that sits inside a screen that already has a heading — the
   * missions widget of the dashboard, for instance — opens level two.
   */
  headingLevel?: 1 | 2;
};

/**
 * The failure with a way out.
 *
 * The state is shown when the screen could not load its data. The copy comes
 * from the caller, so the primitive never carries a sentence of the
 * interface and never shows the raw message of a failure.
 */
export function ErrorState({
  title,
  description,
  onRetry,
  retryLabel,
  className,
  headingLevel = 2,
}: ErrorStateProps) {
  const Heading = headingLevel === 1 ? "h1" : "h2";

  return (
    <div
      className={[
        "flex flex-col items-center justify-center gap-3 px-6 py-10 text-center",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      role="alert"
    >
      <Heading
        className={
          headingLevel === 1
            ? "text-2xl font-bold text-ink"
            : "text-lg font-semibold text-ink"
        }
      >
        {title}
      </Heading>

      {description ? (
        <p className="text-[1.0625rem] leading-relaxed text-muted">
          {description}
        </p>
      ) : null}

      {onRetry ? (
        <div className="mt-3">
          <Button onClick={onRetry} size="md">
            {retryLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
