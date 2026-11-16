/**
 * The AIVO body content.
 *
 * The body feature owns the history of the weight of the user. The helpers
 * below turn the measurements of the server into the values the two clients
 * show, so the Web app and the Mobile app read the same history in the same
 * order and say the same thing about a change.
 *
 * Nothing here calculates a metric: the BMI, the trends and the body metrics
 * of the dashboard belong to the deterministic engine of `@aivo/analytics`.
 */

export * from "./history";
