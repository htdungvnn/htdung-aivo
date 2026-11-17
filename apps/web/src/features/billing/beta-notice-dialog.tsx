"use client";

import { useEffect, useRef } from "react";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The notice that AIVO is a beta and takes no payment yet.
 *
 * Every payment action of the subscription screen opens it instead of
 * starting a payment. The dialog is modal: the focus moves to its only
 * action, Escape and the backdrop close it, and the focus goes back to the
 * button that opened it, so a keyboard user never loses their place.
 */
export function BetaNoticeDialog({
  open,
  onClose,
  returnFocusTo,
}: {
  open: boolean;
  onClose: () => void;
  /** The control that opened the dialog, focused again when it closes. */
  returnFocusTo: HTMLElement | null;
}) {
  const { t } = useLocale();
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
      // The dialog has one control, so Tab stays on it.
      if (event.key === "Tab") {
        event.preventDefault();
        closeRef.current?.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      returnFocusTo?.focus();
    };
  }, [open, onClose, returnFocusTo]);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
        onClick={onClose}
      />

      <div
        aria-describedby="beta-notice-body"
        aria-labelledby="beta-notice-title"
        aria-modal="true"
        className="relative w-full max-w-md rounded-[var(--radius-panel)] border border-line bg-surface p-7 shadow-[var(--shadow-lift)]"
        role="dialog"
      >
        <h2
          className="text-xl font-bold tracking-[-0.01em] text-ink"
          id="beta-notice-title"
        >
          {t("subscription.beta.title")}
        </h2>
        <p
          className="mt-3 text-[0.9375rem] leading-relaxed text-muted"
          id="beta-notice-body"
        >
          {t("subscription.beta.body")}
        </p>

        <button
          className="mt-6 min-h-11 w-full rounded-full bg-brand-surface px-6 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          onClick={onClose}
          ref={closeRef}
          type="button"
        >
          {t("subscription.beta.close")}
        </button>
      </div>
    </div>
  );
}
