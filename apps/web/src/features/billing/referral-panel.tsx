"use client";

import { useCallback, useEffect, useId, useState, type FormEvent } from "react";

import { inviteLink } from "@aivo/navigation";
import type { ReferralSummary } from "@aivo/types";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { getReferral, redeemReferral } from "./api";
import { normalizeReferralCode, readReferralCode } from "./referral-storage";

type LoadState = "loading" | "ready" | "error";
type Feedback = { tone: "success" | "error"; text: string } | null;

/**
 * The referral program of the user.
 *
 * The panel shows the invite code of the user and lets them share it, and
 * offers to redeem the code of a friend while the server still allows it.
 * The rules and the numbers come from the server.
 */
export function ReferralPanel() {
  const { t } = useLocale();
  const failureMessage = useFailureMessage();
  const inputId = useId();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [summary, setSummary] = useState<ReferralSummary | null>(null);
  const [shareFeedback, setShareFeedback] = useState<Feedback>(null);
  const [code, setCode] = useState(() =>
    typeof window === "undefined" ? "" : (readReferralCode() ?? ""),
  );
  const [redeeming, setRedeeming] = useState(false);
  const [redeemFeedback, setRedeemFeedback] = useState<Feedback>(null);

  const load = useCallback(() => {
    let active = true;
    setLoadState("loading");

    void getReferral()
      .then((result) => {
        if (active) {
          setSummary(result);
          setLoadState("ready");
        }
      })
      .catch(() => {
        if (active) {
          setLoadState("error");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => load(), [load]);

  if (loadState === "loading") {
    return null;
  }

  if (loadState === "error" || !summary) {
    return (
      <section
        className="rounded-[var(--radius-panel)] border border-line bg-surface p-6"
        data-testid="referral-error"
      >
        <p className="text-sm text-muted" role="alert">
          {t("referral.loadFailed")}
        </p>
        <button
          className="mt-3 min-h-11 rounded-full border border-line px-5 text-sm font-semibold text-brand"
          onClick={() => load()}
          type="button"
        >
          {t("common.tryAgain")}
        </button>
      </section>
    );
  }

  const link = inviteLink(summary.code);
  const message = t("referral.shareMessage", {
    days: summary.inviteeDays,
    url: link,
  });

  const share = async () => {
    setShareFeedback(null);
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ text: message });
        return;
      }
      await navigator.clipboard.writeText(link);
      setShareFeedback({ tone: "success", text: t("referral.copied") });
    } catch (caught) {
      // Closing the share sheet is a choice of the user, not a failure.
      if (caught instanceof DOMException && caught.name === "AbortError") {
        return;
      }
      setShareFeedback({ tone: "error", text: t("referral.shareFailed") });
    }
  };

  const redeem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (redeeming) {
      return;
    }

    const normalized = normalizeReferralCode(code);
    if (normalized === null) {
      setRedeemFeedback({ tone: "error", text: t("referral.invalidFormat") });
      return;
    }

    setRedeeming(true);
    setRedeemFeedback(null);
    try {
      const result = await redeemReferral(normalized);
      setSummary(result);
      setRedeemFeedback({
        tone: "success",
        text: t("referral.redeemed", { days: result.inviteeDays }),
      });
    } catch (caught) {
      setRedeemFeedback({
        tone: "error",
        text: failureMessage(caught, "referral.loadFailed"),
      });
    } finally {
      setRedeeming(false);
    }
  };

  return (
    <section
      aria-labelledby="referral-title"
      className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
      data-testid="referral-panel"
    >
      <h2
        className="text-sm font-semibold tracking-wide text-brand/70"
        id="referral-title"
      >
        {t("referral.title")}
      </h2>
      <p className="mt-3 max-w-[60ch] text-[0.9375rem] leading-relaxed text-ink">
        {t("referral.lead", {
          inviteeDays: summary.inviteeDays,
          inviterDays: summary.inviterDays,
          maxRewards: summary.maxRewards,
        })}
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <p className="flex flex-col">
          <span className="text-xs text-muted">{t("referral.codeLabel")}</span>
          <span
            className="font-mono text-2xl font-bold tracking-[0.2em] text-ink"
            data-testid="referral-code"
          >
            {summary.code}
          </span>
        </p>
        <button
          className="min-h-11 rounded-full bg-brand-surface px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          data-testid="referral-share"
          onClick={() => void share()}
          type="button"
        >
          {t("referral.share")}
        </button>
      </div>

      <p
        className={`mt-2 min-h-5 text-sm ${shareFeedback?.tone === "error" ? "text-danger" : "text-muted"}`}
        role="status"
      >
        {shareFeedback?.text ?? ""}
      </p>

      {summary.invited > 0 ? (
        <p className="mt-2 text-sm text-muted" data-testid="referral-stats">
          {t("referral.stats", {
            invited: summary.invited,
            days: summary.rewardedDays,
          })}
        </p>
      ) : null}

      {summary.redeemed ? (
        <p className="mt-6 text-sm text-muted" data-testid="referral-redeemed">
          {redeemFeedback?.tone === "success"
            ? redeemFeedback.text
            : t("referral.redeemedBefore")}
        </p>
      ) : null}

      {!summary.redeemed && summary.canRedeem ? (
        <form
          className="mt-6 border-t border-line pt-6"
          data-testid="referral-redeem"
          noValidate
          onSubmit={(event) => void redeem(event)}
        >
          <h3 className="text-[0.9375rem] font-semibold text-ink">
            {t("referral.redeemTitle")}
          </h3>
          <p className="mt-1 text-sm text-muted">
            {t("referral.redeemLead", { days: summary.inviteeDays })}
          </p>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-sm text-muted" htmlFor={inputId}>
              {t("referral.redeemLabel")}
              <input
                aria-describedby={redeemFeedback ? `${inputId}-feedback` : undefined}
                aria-invalid={redeemFeedback?.tone === "error"}
                autoCapitalize="characters"
                autoComplete="off"
                className="min-h-11 w-48 rounded-[var(--radius-control)] border border-line bg-canvas px-3 font-mono text-base tracking-[0.15em] text-ink uppercase"
                id={inputId}
                maxLength={8}
                onChange={(event) => setCode(event.target.value)}
                placeholder={t("referral.redeemPlaceholder")}
                value={code}
              />
            </label>
            <button
              className="min-h-11 rounded-full border border-line px-5 text-sm font-semibold text-brand disabled:opacity-50"
              data-testid="referral-redeem-submit"
              disabled={redeeming || code.trim().length === 0}
              type="submit"
            >
              {redeeming ? t("referral.redeeming") : t("referral.redeem")}
            </button>
          </div>
          <p
            className={`mt-2 min-h-5 text-sm ${redeemFeedback?.tone === "error" ? "text-danger" : "text-muted"}`}
            id={`${inputId}-feedback`}
            role="status"
          >
            {redeemFeedback?.text ?? ""}
          </p>
        </form>
      ) : null}
    </section>
  );
}
