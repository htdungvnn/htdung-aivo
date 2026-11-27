/**
 * The seed of AIVO.
 *
 * The package holds the builders of the seed and the names of the SQL files
 * it generates. The API reads the SQL files of `packages/seed/sql`, and the
 * CI check re-runs the builders and compares the files, so the packages of
 * the product and the seed never drift apart.
 *
 * The seed is data, never schema. The tables are created by the migrations of
 * the API and the rows are written by the files of this package.
 */

import { buildAiControlSeed } from "./ai-control";
import { buildCommonDataSeed } from "./common-data";
import { buildExerciseGuideSeed } from "./exercise-guide";

export {
  EXERCISE_GUIDE_SEED_DATE,
  SEED_DATE,
  SEED_SQL_DIRECTORY,
} from "./constants";

export { insertStatement, literal, seedHeader } from "./sql";

export {
  buildCommonDataSeed,
  priceRows,
  templateRows,
  PROGRAM_TEMPLATE_VERSION,
  type PriceObservationSeedRow,
  type ProgramTemplateSeedRow,
} from "./common-data";

export {
  buildExerciseGuideSeed,
  exerciseGuideRows,
  type ExerciseGuideSeedRow,
} from "./exercise-guide";

export { aiControlRows, buildAiControlSeed } from "./ai-control";

/**
 * The file of the seed of the common data.
 *
 * The file holds the prices of the curated library and the templates of the
 * programs.
 */
export const COMMON_DATA_SEED_FILE = "0022_aivo_common_data.sql";

/**
 * The file of the seed of the switch of the AI.
 */
export const AI_CONTROL_SEED_FILE = "0015_aivo_ai_control.sql";

/**
 * The file of the seed of the guides of the exercises.
 */
export const EXERCISE_GUIDE_SEED_FILE = "0025_aivo_exercise_guide.sql";

/**
 * The seed files of the package, with the builder of each of them.
 *
 * The generator writes these files and the CI check compares them, so a file
 * that is missing or a builder that produces something else is a failure.
 *
 * The files are applied in the order of their names, which is the order of
 * the migrations they belong to, so the tables exist when the rows are
 * written.
 */
export const SEED_FILES: ReadonlyArray<{
  /** The name of the file. */
  file: string;
  /** The builder of the content of the file. */
  build: () => string;
}> = [
  {
    file: AI_CONTROL_SEED_FILE,
    build: buildAiControlSeed,
  },
  {
    file: COMMON_DATA_SEED_FILE,
    build: buildCommonDataSeed,
  },
  {
    file: EXERCISE_GUIDE_SEED_FILE,
    build: buildExerciseGuideSeed,
  },
];
