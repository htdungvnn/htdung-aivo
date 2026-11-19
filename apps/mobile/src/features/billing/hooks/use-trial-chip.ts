import { useEffect, useState } from "react";

import { useAuth } from "@/features/auth/hooks/use-auth";

import { getTrial } from "../api";
import { trialChipModel, type TrialChipModel } from "../trial-chip-model";

/**
 * Read the trial for the chip of the Home page.
 *
 * A failure is silent: the chip is a reminder, never an error banner.
 */
export function useTrialChip(): TrialChipModel | null {
  const { getToken } = useAuth();
  const [model, setModel] = useState<TrialChipModel | null>(null);

  useEffect(() => {
    let active = true;

    void (async () => {
      try {
        const token = await getToken();

        if (!token) {
          return;
        }

        const trial = await getTrial(token);

        if (active) {
          setModel(trialChipModel(trial));
        }
      } catch {
        // Silent by design.
      }
    })();

    return () => {
      active = false;
    };
  }, [getToken]);

  return model;
}
