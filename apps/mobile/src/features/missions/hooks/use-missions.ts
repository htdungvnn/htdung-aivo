import { useCallback, useEffect, useState } from "react";

import type { DailyMission, DailyMissionsResponse } from "@aivo/types";

import { useAuth } from "@/features/auth/hooks/use-auth";

import { completeMission, getMissions } from "../api";

/**
 * The state of the missions hook.
 */
export type MissionsState = {
  /** The missions of the day, when they were loaded. */
  missions: DailyMissionsResponse | null;
  /** True while the missions are loading. */
  isLoading: boolean;
  /** True when the last load failed. */
  hasError: boolean;
  /** The mission that is being completed, when one is. */
  pendingId: string | null;
  /** Load the missions again. */
  reload: () => void;
  /** Complete a mission by hand. */
  complete: (mission: DailyMission) => Promise<void>;
};

/**
 * The hook of the daily missions.
 *
 * The hook owns the loading, the empty and the error states of the widget,
 * so the widget itself stays thin. It never calculates an XP value and never
 * decides whether a mission is completed: every number comes from the
 * server.
 */
export function useMissions(): MissionsState {
  const { getToken } = useAuth();

  const [missions, setMissions] = useState<DailyMissionsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const load = useCallback(async () => {
    const token = await getToken();

    if (!token) {
      setIsLoading(false);
      setHasError(true);

      return;
    }

    setIsLoading(true);
    setHasError(false);

    try {
      setMissions(await getMissions(token));
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    // The load is kicked off from the effect on purpose: the widget reads the
    // missions when it appears.
    const timer = setTimeout(() => {
      void load();
    }, 0);

    return () => clearTimeout(timer);
  }, [load, reloadToken]);

  const complete = useCallback(
    async (mission: DailyMission) => {
      const token = await getToken();

      if (!token) {
        return;
      }

      setPendingId(mission.id);

      try {
        const updated = await completeMission(token, mission.id);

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
        // The failure is silent on purpose: the mission keeps its state and
        // the user can try again.
      } finally {
        setPendingId(null);
      }
    },
    [getToken],
  );

  return {
    missions,
    isLoading,
    hasError,
    pendingId,
    reload: () => setReloadToken((token) => token + 1),
    complete,
  };
}
