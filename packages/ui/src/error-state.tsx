import { Button } from "./button";

export type ErrorStateProps = {
  title: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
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
}: ErrorStateProps) {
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
      <p className="text-lg font-semibold text-ink">{title}</p>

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
