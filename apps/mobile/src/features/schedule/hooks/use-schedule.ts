import { useCallback, useEffect, useState } from "react";

import type {
  ScheduleDayResponse,
  ScheduleItem,
  ScheduleSuggestion,
  ScheduleWeekResponse,
} from "@aivo/types";
import {
  skipReplacesWorkout,
  snapshotOf,
  type ScheduleItemSnapshot,
  type ScheduleSkipReason,
} from "@aivo/schedule-content";

import { useAuth } from "@/features/auth/hooks/use-auth";
import { usePaywall } from "@/features/billing/hooks/use-paywall";

import type { PaywallReason } from "@aivo/billing-content";

import {
  getScheduleToday,
  getScheduleWeek,
  resolveScheduleConflicts,
  skipScheduleItem,
  swapScheduleExercise,
  swapScheduleMeal,
  updateScheduleItem,
} from "../api";

/**
 * The state of the schedule of the day.
 */
export type ScheduleTodayState = {
  /** The day, when it was loaded. */
  day: ScheduleDayResponse | null;
  /** True while the day is loading. */
  isLoading: boolean;
  /** True when the last load failed. */
  hasError: boolean;
  /** The activity that is being changed, when one is. */
  pendingId: string | null;
  /** The suggestion of the engine, when there is one. */
  suggestion: ScheduleSuggestion | null;
  /**
   * A skip that was just done, and that can still be taken back.
   *
   * The notice stays for ten seconds. After that the change is final.
   */
  undoable: { itemId: string; snapshot: ScheduleItemSnapshot } | null;
  /** Load the day again. */
  reload: () => void;
  /** Mark an activity as completed. */
  complete: (item: ScheduleItem) => Promise<void>;
  /** Skip an activity and record the reason. */
  skip: (item: ScheduleItem, reason?: ScheduleSkipReason) => Promise<void>;
  /**
   * Take a skip back.
   *
   * The activity goes back to the status it had, and the day is read again
   * because a recovery session may have been added to it.
   */
  undoSkip: () => Promise<void>;
  /** Let the undo notice go away. */
  dismissUndo: () => void;
  /**
   * Swap one exercise of a workout.
   *
   * @returns `false` when the swap failed, so the screen can say so.
   */
  swapExercise: (item: ScheduleItem, exerciseId: string) => Promise<boolean>;
  /**
   * Swap the dish of a meal.
   *
   * @returns `false` when no other dish could be found.
   */
  swapMeal: (item: ScheduleItem) => Promise<boolean>;
  /**
   * Let the server resolve the conflicts of the day.
   *
   * The server decides what moves: the client never sends a time of its own.
   *
   * @returns The number of activities the engine moved and the conflicts it
   * could not clear, or `null` when the resolution failed.
   */
  resolveConflicts: () => Promise<ScheduleConflictResolution | null>;
  /** True while the conflicts of the day are being resolved. */
  isResolving: boolean;
  /**
   * The reason of the paywall, when the last resolution was refused by it.
   *
   * The resolution of the conflicts is metered: a plan that does not carry
   * the adaptive schedule, or a period whose quota is used up, refuses the
   * call with a code of the plan. The refusal is a paywall and not a
   * failure, so the screen shows the prompt of the upgrade.
   */
  paywallReason: PaywallReason | null;
};

/**
 * The answer of the resolution of the conflicts of a day.
 */
export type ScheduleConflictResolution = {
  /** The number of activities the engine moved. */
  movedItems: number;
  /** The conflicts the engine could not clear. */
  remainingConflicts: number;
};

/**
 * The hook of the schedule of the day.
 *
 * The hook owns the loading, the empty and the error states, so the screen
 * itself stays thin. It never places an activity and never decides whether
 * an activity is missed: every number comes from the server.
 */
export function useScheduleToday(
  options: {
    /**
     * `true` on the Schedule screen only: it is the one screen that may
     * start the AI notes of the day. Home reads the same day without it.
     */
    explain?: boolean;
  } = {},
): ScheduleTodayState {
  const explain = options.explain === true;
  const { getToken } = useAuth();
  // `read` is stable; the object of the hook is new on every render.
  const { reason: paywallReason, read: readPaywall } = usePaywall();

  const [day, setDay] = useState<ScheduleDayResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<ScheduleSuggestion | null>(null);
  const [undoable, setUndoable] = useState<{
    itemId: string;
    snapshot: ScheduleItemSnapshot;
  } | null>(null);
  const [isResolving, setIsResolving] = useState(false);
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
      setDay(await getScheduleToday(token, { explain }));
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [getToken, explain]);

  useEffect(() => {
    // The load is kicked off from the effect on purpose: the screen reads the
    // day when it appears.
    const timer = setTimeout(() => {
      void load();
    }, 0);

    return () => clearTimeout(timer);
  }, [load, reloadToken]);

  const complete = useCallback(
    async (item: ScheduleItem) => {
      const token = await getToken();

      if (!token) {
        return;
      }

      setPendingId(item.id);

      try {
        const result = await updateScheduleItem(token, item.id, {
          status: "COMPLETED",
        });

        setDay((current) =>
          current
            ? {
                ...current,
                items: current.items.map((candidate) =>
                  candidate.id === result.item.id ? result.item : candidate,
                ),
              }
            : current,
        );
      } catch {
        // The activity keeps its state and the user can try again: a failed
        // tap never shows a banner.
      } finally {
        setPendingId(null);
      }
    },
    [getToken],
  );

  const skip = useCallback(
    async (item: ScheduleItem, reason?: ScheduleSkipReason) => {
      const token = await getToken();

      if (!token) {
        return;
      }

      setPendingId(item.id);

      try {
        const result = await skipScheduleItem(token, item.id, reason);

        setDay((current) =>
          current
            ? {
                ...current,
                items: current.items.map((candidate) =>
                  candidate.id === result.item.id ? result.item : candidate,
                ),
              }
            : current,
        );

        setSuggestion(result.suggestion);

        // The skip can still be taken back, so the snapshot of the activity
        // is kept until the notice goes away.
        setUndoable({ itemId: item.id, snapshot: snapshotOf(item) });

        // A tired or sore user gets a recovery session in place of the
        // workout: the day is read again to show it.
        if (skipReplacesWorkout(item, reason)) {
          setReloadToken((value) => value + 1);
        }
      } catch {
        // The activity keeps its state and the user can try again.
      } finally {
        setPendingId(null);
      }
    },
    [getToken],
  );

  /**
   * Take the skip back.
   *
   * The activity goes back to the status it had, and the day is read again
   * because a recovery session may have been added to it.
   */
  const undoSkip = useCallback(async () => {
    const undo = undoable;

    setUndoable(null);

    const token = await getToken();

    if (!undo || !token) {
      return;
    }

    setPendingId(undo.itemId);

    try {
      await updateScheduleItem(token, undo.itemId, {
        status: undo.snapshot.status,
      });

      setReloadToken((value) => value + 1);
    } catch {
      // The activity keeps its state and the user can try again.
    } finally {
      setPendingId(null);
    }
  }, [getToken, undoable]);

  const swapExercise = useCallback(
    async (item: ScheduleItem, exerciseId: string) => {
      const token = await getToken();

      if (!token) {
        return false;
      }

      setPendingId(item.id);

      try {
        const result = await swapScheduleExercise(token, item.id, exerciseId);

        setDay((current) =>
          current
            ? {
                ...current,
                items: current.items.map((candidate) =>
                  candidate.id === result.item.id ? result.item : candidate,
                ),
              }
            : current,
        );

        return true;
      } catch {
        return false;
      } finally {
        setPendingId(null);
      }
    },
    [getToken],
  );

  const swapMeal = useCallback(
    async (item: ScheduleItem) => {
      const token = await getToken();

      if (!token) {
        return false;
      }

      setPendingId(item.id);

      try {
        const result = await swapScheduleMeal(token, item.id);

        setDay((current) =>
          current
            ? {
                ...current,
                items: current.items.map((candidate) =>
                  candidate.id === result.item.id ? result.item : candidate,
                ),
              }
            : current,
        );

        return true;
      } catch {
        return false;
      } finally {
        setPendingId(null);
      }
    },
    [getToken],
  );

  /**
   * Let the server resolve the conflicts of the day.
   *
   * The server decides what moves, so the client never sends a time of its
   * own. The day is read again after the resolution, so the screen shows
   * the day as it stands.
   */
  const resolveConflicts = useCallback(async (): Promise<ScheduleConflictResolution | null> => {
    const token = await getToken();

    if (!token || !day) {
      return null;
    }

    setIsResolving(true);

    try {
      const result = await resolveScheduleConflicts(token, day.date);

      setDay(result.day);

      return {
        movedItems: result.movedItems,
        remainingConflicts: result.remainingConflicts.length,
      };
    } catch (caught) {
      // A locked adaptive schedule or an exhausted quota is a paywall and
      // not a failure: the hook keeps the reason and the screen shows the
      // prompt of the upgrade. Any other failure leaves the day as it was,
      // so the user can try again and never sees a banner.
      readPaywall(caught);

      return null;
    } finally {
      setIsResolving(false);
    }
  }, [day, getToken, readPaywall]);

  return {
    day,
    isLoading,
    hasError,
    pendingId,
    suggestion,
    undoable,
    isResolving,
    paywallReason,
    reload: () => setReloadToken((token) => token + 1),
    complete,
    skip,
    undoSkip,
    dismissUndo: () => setUndoable(null),
    swapExercise,
    swapMeal,
    resolveConflicts,
  };
}

/**
 * The state of the schedule of the week.
 */
export type ScheduleWeekState = {
  /** The week, when it was loaded. */
  week: ScheduleWeekResponse | null;
  /** True while the week is loading. */
  isLoading: boolean;
  /** True when the last load failed. */
  hasError: boolean;
  /** Load the week again. */
  reload: () => void;
};

/**
 * The hook of the schedule of the week.
 */
export function useScheduleWeek(): ScheduleWeekState {
  const { getToken } = useAuth();

  const [week, setWeek] = useState<ScheduleWeekResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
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
      setWeek(await getScheduleWeek(token));
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);

    return () => clearTimeout(timer);
  }, [load, reloadToken]);

  return {
    week,
    isLoading,
    hasError,
    reload: () => setReloadToken((token) => token + 1),
  };
}