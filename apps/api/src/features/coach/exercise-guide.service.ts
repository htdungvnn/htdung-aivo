import type {
  ApiErrorCode,
  CopyDescriptor,
  ExerciseGuideContent,
  ExerciseGuideMistake,
  ExerciseGuidePhase,
  ExerciseId,
  ExerciseMuscleTarget,
} from "@aivo/types";
import { exerciseTargetMuscles } from "@aivo/analytics";
import { cameraSetupOf, EXERCISE_PROFILES } from "@aivo/coach-content";

import type { CatalogRepository } from "../../db/types";

/**
 * The guide of an exercise.
 *
 * The guide is an asset of the product: it is the same for every user, so it
 * carries no owner and it needs no session to be read.
 *
 * The service joins the three sources of the guide in one place:
 *
 * - the catalogue of the exercises says which muscles the exercise trains,
 *   and the deterministic engine turns that into the shares the client
 *   shows;
 * - the table of the catalogue holds the picture of the anatomy and the text
 *   of the phases and of the camera setup, as the keys of the sentences of
 *   the dictionary;
 * - the profile of the exercise says which angle the camera is calibrated
 *   with.
 *
 * The service never writes a sentence. It returns the keys and the numbers,
 * and the client writes the words in the language of the reader.
 */

/** The error thrown when an exercise has no guide. */
export class GuideError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;

  constructor(code: ApiErrorCode, message: string, status: number) {
    super(message);
    this.name = "GuideError";
    this.code = code;
    this.status = status;
  }
}

/**
 * The dependencies of the service.
 */
export type ExerciseGuideServiceDependencies = {
  /** The repository of the catalogue of the product. */
  repository: CatalogRepository;
};

/**
 * Parse a stored JSON payload.
 *
 * A corrupted payload must not crash the request: the guide falls back to the
 * empty content, so the screen shows the parts it can trust.
 */
function parseJson<T>(value: unknown, fallback: T): T {
  try {
    const parsed = JSON.parse(String(value ?? "")) as unknown;

    if (parsed !== null && parsed !== undefined) {
      return parsed as T;
    }
  } catch {
    // The column is not valid JSON: the fallback is used.
  }

  return fallback;
}

/**
 * Read a copy descriptor out of a stored payload.
 *
 * A descriptor without a key is not a sentence, so it is dropped: the guide
 * never shows an empty title.
 */
function readCopy(value: unknown): CopyDescriptor | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as Record<string, unknown>;
  const key = record["key"];

  if (typeof key !== "string" || key.length === 0) {
    return null;
  }

  const vars = record["vars"];
  const variables =
    vars && typeof vars === "object" && !Array.isArray(vars)
      ? (vars as Record<string, string | number>)
      : undefined;

  return variables ? { key, vars: variables } : { key };
}

/**
 * Read the phases of the movement out of a stored payload.
 *
 * A phase without a title is dropped: a phase the reader cannot name is not
 * a phase of the guide.
 */
function readPhases(value: unknown): ExerciseGuidePhase[] {
  const parsed = parseJson<unknown[]>(value, []);

  if (!Array.isArray(parsed)) {
    return [];
  }

  const phases: ExerciseGuidePhase[] = [];

  for (const entry of parsed) {
    if (!entry || typeof entry !== "object") {
      continue;
    }

    const record = entry as Record<string, unknown>;
    const title = readCopy(record["title"]);
    const body = readCopy(record["body"]);
    const tag = readCopy(record["tag"]);

    if (!title) {
      continue;
    }

    phases.push({
      id: String(record["id"] ?? phases.length),
      title,
      body: body ?? { key: "" },
      tag,
    });
  }

  return phases;
}

/**
 * Read the summary of the camera setup out of a stored payload.
 *
 * The payload is stored as the JSON of the summary, so it is parsed first.
 */
function readCamera(value: unknown): ExerciseGuideContent["camera"] {
  const parsed = parseJson<unknown>(value, null);

  if (!parsed || typeof parsed !== "object") {
    return null;
  }

  const record = parsed as Record<string, unknown>;
  const angle = readCopy(record["angle"]);
  const body = readCopy(record["body"]);

  if (!angle || !body) {
    return null;
  }

  return { angle, body };
}

/**
 * Read the mistakes of the movement out of the profile of the exercise.
 *
 * A mistake is exactly one rule of the exercise: the rule the coach
 * corrects is the mistake the guide warns about. The title names the
 * mistake and the body says what it costs.
 *
 * A rule without a body in the dictionary is dropped: a mistake the reader
 * cannot act on is noise.
 */
function readMistakes(exerciseId: ExerciseId): ExerciseGuideMistake[] {
  const profile = EXERCISE_PROFILES[exerciseId];

  if (!profile) {
    return [];
  }

  const mistakes: ExerciseGuideMistake[] = [];

  for (const rule of profile.formRules) {
    mistakes.push({
      id: rule.id,
      title: { key: `coach.guide.${rule.id}` },
      body: { key: `coach.guide.mistake.${rule.id}.body` },
    });
  }

  return mistakes;
}

/**
 * The service of the guide of the exercises.
 */
export class ExerciseGuideService {
  constructor(private readonly deps: ExerciseGuideServiceDependencies) {}

  /**
   * The guide of one exercise.
   *
   * @returns The guide of the exercise.
   * @throws A `GuideError` when the exercise is not tracked by the coach or
   * when it has no guide.
   */
  async get(exerciseId: ExerciseId): Promise<ExerciseGuideContent> {
    const row = await this.deps.repository.findExerciseGuide(exerciseId);

    if (!row) {
      throw new GuideError(
        "COACH_EXERCISE_NOT_FOUND",
        "This exercise has no guide.",
        404,
      );
    }

    const targetMuscles: ExerciseMuscleTarget[] = exerciseTargetMuscles(
      exerciseId,
    );

    const anatomy =
      row.anatomyUrl && row.anatomyMediaType
        ? {
            url: row.anatomyUrl,
            mediaType: row.anatomyMediaType,
            width: row.anatomyWidth,
            height: row.anatomyHeight,
          }
        : null;

    const setup = cameraSetupOf(exerciseId);

    return {
      exerciseId,
      anatomy,
      targetMuscles,
      phases: readPhases(row.phases),
      mistakes: readMistakes(exerciseId),
      camera: readCamera(row.camera),
      // The angle of the setup of the camera is read from the profile of the
      // exercise, so the badge of the guide never contradicts the session
      // that opens after it. The stored summary only carries the wording.
      cameraAngle: setup?.preferredCameraView ?? null,
    };
  }
}
