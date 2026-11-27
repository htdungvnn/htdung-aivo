/**
 * The seed of AIVO.
 *
 * The seed is the data the product reads but never writes: the price of a
 * food of the curated library, the template of a program, the guide of an
 * exercise and the state of the switch of the AI. It lives in one package, so
 * the same seed is read by the API, by the CI and by the local database.
 *
 * **The seed is generated, never written by hand.** The SQL files under
 * `packages/seed/sql` are the output of the builders of this package, and the
 * output is committed, so a deploy never depends on the generator running.
 * The CI check `scripts/ci/check-seed-data.mjs` re-runs the builders and
 * compares the files, so the packages and the seed never drift apart.
 *
 * **The rule of the seed.** Data goes into the database when it has a write
 * cadence that is faster than a deploy. The price of a dish changes weekly
 * and the product edits a program template without a release, so both are
 * rows. The structure of the food library is code: the Web app builds the
 * public calorie pages and the sitemap from it at build time, with no
 * database involved.
 *
 * **The seed is data, never schema.** The tables are created by the
 * migrations of the API, under `apps/api/migrations`. A migration and a seed
 * file never travel together, so a deploy can apply them in the order it
 * needs and a change of the schema never rewrites the rows.
 */

/**
 * The day the seed of the common data was written.
 *
 * The day is the day of the migration, so the observations of the seed are
 * never in the future.
 */
export const SEED_DATE = "2026-11-20";

/**
 * The day the seed of the guides of the exercises was written.
 */
export const EXERCISE_GUIDE_SEED_DATE = "2026-11-27";

/**
 * The directory of the SQL files of the seed, relative to the repository
 * root.
 *
 * The files of the directory hold rows only. The tables they write are
 * created by the migrations of the API, under `apps/api/migrations`.
 */
export const SEED_SQL_DIRECTORY = "packages/seed/sql";
