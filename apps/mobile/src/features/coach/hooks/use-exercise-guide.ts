import { useEffect, useState } from "react";
import type { ExerciseGuideContent, ExerciseId } from "@aivo/types";

import { useAuth } from "@/features/auth/hooks/use-auth";
import { useFailureMessage } from "@/features/settings/use-failure-message";

import { getExerciseGuide } from "../api";

/**
 * The state of the guide of an exercise.
 */
export type ExerciseGuideState = {
  loadState: "loading" | "ready" | "error";
  guide: ExerciseGuideContent | null;
  errorMessage: string | null;
  refresh: () => void;
};

/**
 * The guide of one exercise.
 *
 * The guide is read from the server, because the text of the guide lives in
 * the catalogue of the product and the picture of the anatomy lives in R2.
 * The client never assembles the guide on its own: a client that builds its
 * own guide would show a guide the coach does not know.
 */
export function useExerciseGuide(exerciseId: ExerciseId): ExerciseGuideState {
  const { getToken } = useAuth();
  const failureMessage = useFailureMessage();

  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [guide, setGuide] = useState<ExerciseGuideContent | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const token = await getToken();
      if (!token) {
        return;
      }

      try {
        const result = await getExerciseGuide(token, exerciseId);

        if (!active) {
          return;
        }
        setGuide(result);
        setLoadState("ready");
      } catch (caught) {
        if (!active) {
          return;
        }
        setErrorMessage(failureMessage(caught, "coach.guide.anatomy.failed"));
        setLoadState("error");
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [exerciseId, getToken, nonce, failureMessage]);

  return {
    loadState,
    guide,
    errorMessage,
    refresh: () => setNonce((current) => current + 1),
  };
}
