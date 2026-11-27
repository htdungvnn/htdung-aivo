import { ErrorState, type ErrorStateProps } from "./error-state";

export type LoadingScreenProps = {
  /** The sentence that says the screen is loading. */
  label: string;
  className?: string;
};

/**
 * A screen that is still loading.
 *
 * The state replaces the whole screen, so it is centered on the canvas of
 * the theme. The sentence comes from the caller, so the primitive never
 * carries a sentence of the interface.
 */
export function LoadingScreen({ label, className }: LoadingScreenProps) {
  return (
    <div
      className={[
        "flex min-h-screen items-center justify-center bg-canvas",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}

export type ErrorScreenProps = Omit<ErrorStateProps, "headingLevel"> & {
  /**
   * The message of the failure.
   *
   * When it is empty, the title alone explains the failure, so the screen
   * never shows an empty line where a sentence should be.
   */
  description?: string;
};

/**
 * A screen that could not load its data.
 *
 * The state replaces the whole screen, so it opens a level one heading: it
 * is the only heading of the page.
 */
export function ErrorScreen({
  title,
  description,
  onRetry,
  retryLabel,
  className,
}: ErrorScreenProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
      <div className="max-w-md">
        <ErrorState
          headingLevel={1}
          title={title}
          description={description}
          onRetry={onRetry}
          retryLabel={retryLabel}
          className={className}
        />
      </div>
    </div>
  );
}
