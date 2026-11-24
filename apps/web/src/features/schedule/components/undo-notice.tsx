"use client";

import { useEffect } from "react";

/**
 * The notice of an undone action.
 *
 * The notice stays on the screen for a while and then goes away by itself.
 * It never blocks the day: the user keeps working while it is there.
 */
export function UndoNotice({
  message,
  actionLabel,
  onAction,
  onExpire,
  durationMs,
}: {
  /** The sentence the notice shows. */
  message: string;
  /** The label of the action that takes the change back. */
  actionLabel: string;
  /** The action that takes the change back. */
  onAction: () => void;
  /** The action that runs when the notice goes away. */
  onExpire: () => void;
  /** How long the notice stays, in milliseconds. */
  durationMs: number;
}) {
  useEffect(() => {
    const timer = setTimeout(() => onExpire(), durationMs);

    return () => clearTimeout(timer);
  }, [durationMs, onExpire]);

  return (
    <div
      className="fixed inset-x-0 bottom-6 z-50 flex justify-center px-6"
      data-testid="schedule-undo-notice"
      role="status"
    >
      <div className="flex flex-wrap items-center gap-4 rounded-full bg-ink px-5 py-3 text-sm text-canvas">
        <span>{message}</span>

        <button
          className="font-bold underline underline-offset-2"
          data-testid="schedule-undo-action"
          onClick={onAction}
          type="button"
        >
          {actionLabel}
        </button>
      </div>
    </div>
  );
}
