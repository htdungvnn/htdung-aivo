/**
 * The copy of the state of the body.
 *
 * The engine decides WHICH sentence describes the state of the body, and the
 * client writes the words in the language of the reader. The function is
 * pure: it reads the readiness category and returns the key of the sentence.
 */

import type { BodyState, NullableCopyDescriptor } from "@aivo/types";

/**
 * The sentence that describes a state of the body.
 *
 * Every readiness category has exactly one sentence, so a state is never
 * described by a guess and never by nothing.
 */
export function bodyStateMessage(
  readiness: BodyState["readiness"],
): NullableCopyDescriptor {
  switch (readiness) {
    case "READY":
      return { key: "engineCopy.bodyState.ready" };
    case "MOSTLY_READY":
      return { key: "engineCopy.bodyState.mostlyReady" };
    case "MODERATE_RECOVERY_NEEDED":
      return { key: "engineCopy.bodyState.moderate" };
    case "RECOVERY_RECOMMENDED":
      return { key: "engineCopy.bodyState.recovery" };
    case "INSUFFICIENT_DATA":
      return { key: "engineCopy.bodyState.insufficientData" };
  }
}
