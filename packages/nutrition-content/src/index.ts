/**
 * The AIVO nutrition content.
 *
 * The curated food library, the curated meal library and the nutrition
 * arithmetic live here so that the API, the Web app and the Mobile app all
 * work from the same food data and the same calculations.
 *
 * The library is versioned static data. The database only stores what a user
 * produced: the scans, the meals, the plans and the preferences.
 */

export * from "./calculate";
export * from "./copy";
export * from "./diary";
export * from "./food-pages";
export * from "./foods";
export * from "./meals";
export * from "./types";
