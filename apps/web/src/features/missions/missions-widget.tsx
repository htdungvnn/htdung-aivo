"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import type { DailyMission, DailyMissionsResponse } from "@aivo/types";
import { formatNumber } from "@aivo/i18n";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { Button, ErrorState, Panel } from "@aivo/ui";

import { completeMission, getMissions } from "./api";
import { missionAction } from "./mission-action";

/**
 * The daily missions widget.
 *
 * The widget is the smallest thing that tells the user where the day stands:
 * the streak, the progress towards the daily goal and the missions that are
 * left.
 *
 * The design carries the information in the structure instead of in the
 * decoration: the progress is a row of segments, one per mission, so a user
 * sees how many missions are left instead of reading a percentage.
 *
 * Every number comes from the server. The widget never awards XP and never
 * decides whether a mission is completed.
 */
type LoadState = "loading" | "ready" | "error";

export function MissionsWidget() {
  const { locale, t } = useLocale();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [missions, setMissions] = useState<DailyMissionsResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;

    setLoadState("loading");

    void getMissions()
      .then((result) => {
        if (!active) {
          return;
        }

        setMissions(result);
        setLoadState("ready");
      })
      .catch((caught) => {
        if (!active) {
          return;
        }

        setErrorMessage(failureMessage(caught, "missions.loadFailed"));
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [failureMessage]);

  useEffect(() => load(), [load]);

  const complete = async (mission: DailyMission) => {
    setPendingId(mission.id);

    try {
      const updated = await completeMission(mission.id);

      setMissions((current) =>
        current
          ? {
              ...current,
              missions: current.missions.map((candidate) =>
                candidate.id === updated.id ? updated : candidate,
              ),
            }
          : current,
      );
    } catch {
      // The failure is silent on purpose: the mission keeps its state and the
      // user can try again. The widget never shows a banner for a click.
    } finally {
      setPendingId(null);
    }
  };

  if (loadState === "loading") {
    return (
      <Panel data-testid="missions-widget">
        <p className="text-sm text-muted">{t("missions.loading")}</p>
      </Panel>
    );
  }

  if (loadState === "error" || !missions) {
    return (
      <Panel title={t("missions.title")} data-testid="missions-widget">
        <ErrorState
          title={errorMessage ?? t("missions.loadFailed")}
          onRetry={load}
          retryLabel={t("common.tryAgain")}
        />
      </Panel>
    );
  }

  const { progress, streak } = missions;
  const remaining = Math.max(
    0,
    progress.totalMissionCount - progress.completedMissionCount,
  );

  return (
    <Panel data-testid="missions-widget">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("missions.title")}
          </h2>

          {/* The count alone with a small unit, as on Mobile: 0 is honest. */}
          <p
            className="mt-3 flex items-baseline gap-2"
            data-testid="missions-streak"
          >
            <span className="text-4xl font-extrabold tracking-[-0.03em] text-ink tabular-nums">
              {formatNumber(locale, streak.streak.currentStreak)}
            </span>
            <span className="text-sm text-muted">{t("missions.streak.unit")}</span>
          </p>

          {streak.streak.streakFreezeCount > 0 ? (
            <p className="mt-2 text-sm text-muted">
              {t("missions.freeze.available", {
                count: streak.streak.streakFreezeCount,
              })}
            </p>
          ) : null}
        </div>

        <div className="min-w-[12rem]">
          <p className="text-sm font-semibold tracking-wide text-brand/70">
            {t("missions.goal.title")}
          </p>

          <p
            className="mt-3 text-2xl font-bold tracking-[-0.02em] text-ink"
            data-testid="missions-goal-progress"
          >
            {t("missions.goal.progress", {
              earned: progress.earnedXp,
              required: progress.requiredXp,
            })}
          </p>

          {/*
            The progress is a segment per mission: the user sees how many
            missions are left instead of reading a percentage.
          */}
          <div
            aria-hidden="true"
            className="mt-4 flex gap-1.5"
            data-testid="missions-segments"
          >
            {missions.missions.map((mission) => (
              <span
                className={
                  mission.status === "COMPLETED"
                    ? "h-2 flex-1 rounded-full bg-accent"
                    : "h-2 flex-1 rounded-full bg-line"
                }
                key={mission.id}
              />
            ))}
          </div>

          {progress.goalCompleted ? (
            <p
              className="mt-4 text-sm font-semibold text-brand"
              data-testid="missions-goal-complete"
            >
              {t("missions.goal.complete")}
            </p>
          ) : (progress.remainingXp ?? 0) > 0 ? (
            <p className="mt-4 text-sm text-muted" data-testid="missions-goal-left">
              {t("missions.goal.xpLeft", { xp: progress.remainingXp ?? 0 })}
            </p>
          ) : progress.remainingXp === undefined && remaining > 0 ? (
            // An older API carries no remaining XP: the count is the fallback.
            <p className="mt-4 text-sm text-muted">
              {t("missions.goal.missionsLeft", { count: remaining })}
            </p>
          ) : null}

          {progress.perfectDay ? (
            <p
              className="mt-2 text-sm font-semibold text-brand"
              data-testid="missions-perfect-day"
            >
              {t("missions.perfectDay")}
            </p>
          ) : null}
        </div>
      </div>

      {missions.missions.length === 0 ? (
        <p
          className="mt-7 text-[1.0625rem] leading-relaxed text-muted"
          data-testid="missions-empty"
        >
          {t("missions.empty")}
        </p>
      ) : (
        <ul className="mt-7 flex flex-col gap-1" data-testid="missions-list">
          {missions.missions.map((mission) => {
            const completed = mission.status === "COMPLETED";
            const action = missionAction(mission);

            return (
              <li
                className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3 first:border-t-0"
                key={mission.id}
              >
                <span className="flex items-baseline gap-3">
                  <span
                    aria-hidden="true"
                    className={
                      completed
                        ? "text-base text-brand"
                        : "text-base text-muted/60"
                    }
                  >
                    {completed ? "✓" : "○"}
                  </span>

                  <span
                    className={
                      completed
                        ? "text-[1.0625rem] text-muted line-through"
                        : "text-[1.0625rem] font-medium text-ink"
                    }
                  >
                    {t(`missions.kind.${mission.kind}`)}
                  </span>
                </span>

                <span className="flex items-center gap-4">
                  {!completed && mission.currentValue > 0 ? (
                    <span className="text-sm text-muted">
                      {t("missions.mission.progress", {
                        current: Math.round(mission.currentValue),
                        target: Math.round(mission.target),
                        unit: t(`missions.unit.${mission.unit}`),
                      })}
                    </span>
                  ) : null}

                  <span className="text-sm font-semibold text-brand/70">
                    {t("missions.mission.xp", { xp: mission.xpReward })}
                  </span>

                  {!completed && mission.manual ? (
                    <Button
                      className="px-4 py-2 text-sm"
                      data-testid={`missions-complete-${mission.kind}`}
                      disabled={pendingId === mission.id}
                      onClick={() => void complete(mission)}
                      variant="secondary"
                    >
                      {t("missions.mission.manual")}
                    </Button>
                  ) : null}

                  {action ? (
                    <Link
                      aria-label={t("navigation.missionAction.label", {
                        action: t(`navigation.quickActions.${action.labelAction}`),
                        mission: t(`missions.kind.${mission.kind}`),
                      })}
                      className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm font-semibold text-ink transition-colors hover:border-brand/40 focus-visible:outline-2 focus-visible:outline-brand"
                      data-testid={`missions-action-${mission.kind}`}
                      href={action.href}
                    >
                      {t(`navigation.quickActions.${action.labelAction}`)}
                    </Link>
                  ) : null}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
