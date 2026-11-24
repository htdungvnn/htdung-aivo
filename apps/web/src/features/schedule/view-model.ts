/**
 * The view model of the schedule.
 *
 * The module re-exports the shared view model of `@aivo/schedule-content`, so
 * the Web app and the Mobile app render the same day with the same words.
 *
 * It exists only so the imports of the feature keep their shape: every
 * screen of the Web app already reads from this path.
 */

export * from "@aivo/schedule-content";
