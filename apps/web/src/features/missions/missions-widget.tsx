"use client";

import { useCallback, useEffect, useState } from "react";

import type { DailyMission, DailyMissionsResponse } from "@aivo/types";

import { useLocale } from "@/src/features/settings/locale-provider";
import { useFailureMessage } from "@/src/features/settings/use-failure-message";

import { completeMission, getMissions } from "./api";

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
  const { t } = useLocale();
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
      <section
        className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
        data-testid="missions-widget"
      >
        <p className="text-sm text-muted">{t("missions.loading")}</p>
      </section>
    );
  }

  if (loadState === "error" || !missions) {
    return (
      <section
        className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
        data-testid="missions-widget"
      >
        <h2 className="text-sm font-semibold tracking-wide text-brand/70">
          {t("missions.title")}
        </h2>

        <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted">
          {errorMessage ?? t("missions.loadFailed")}
        </p>

        <button
          className="mt-6 rounded-full bg-brand-surface px-6 py-3 text-sm font-semibold text-white"
          onClick={load}
          type="button"
        >
          {t("common.tryAgain")}
        </button>
      </section>
    );
  }

  const { progress, streak } = missions;
  const remaining = Math.max(
    0,
    progress.totalMissionCount - progress.completedMissionCount,
  );

  return (
    <section
      className="rounded-[var(--radius-panel)] border border-line bg-surface p-8"
      data-testid="missions-widget"
    >
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <h2 className="text-sm font-semibold tracking-wide text-brand/70">
            {t("missions.title")}
          </h2>

          <p
            className="mt-3 text-5xl font-extrabold tracking-[-0.04em] text-ink"
            data-testid="missions-streak"
          >
            {streak.streak.currentStreak > 0
              ? t("missions.streak", { days: streak.streak.currentStreak })
              : t("missions.streak.none")}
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
          ) : remaining > 0 ? (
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
                    <button
                      className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50"
                      data-testid={`missions-complete-${mission.kind}`}
                      disabled={pendingId === mission.id}
                      onClick={() => void complete(mission)}
                      type="button"
                    >
                      {t("missions.mission.manual")}
                    </button>
                  ) : null}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
