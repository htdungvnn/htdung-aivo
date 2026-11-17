/**
 * The sample data of the landing page.
 *
 * The landing page shows what AIVO looks like with a few weeks of data, so a
 * visitor can try the charts before signing up. Every number here is an
 * example written out by hand, and the page labels it as one
 * (`landing.sampleData`). Nothing is calculated from it: the summaries are
 * stored next to the series they describe, as the API of the app would send
 * them.
 */

/** The weight of every week of the example, in kilograms. */
export const SAMPLE_WEIGHT = [
  78, 77.6, 77.1, 76.8, 76.4, 75.9, 75.3, 74.9, 74.6, 73.9, 73.2, 72.2,
] as const;

/** The periods the visitor can read, with the change of each one. */
export const SAMPLE_PERIODS = [
  { weeks: 4, changeKg: -2.4 },
  { weeks: 8, changeKg: -4.2 },
  { weeks: 12, changeKg: -5.8 },
] as const;

export const SAMPLE_CALORIE_TARGET = 1850;

/** The days of the sample week within the calorie target. */
export const SAMPLE_DAYS_ON_TARGET = 6;

/** The minutes of training of every week of the example. */
export const SAMPLE_TRAINING_MINUTES = [
  90, 120, 135, 45, 150, 165, 140, 180, 175, 160, 190, 205,
] as const;

/** The sessions of the twelve weeks of the example. */
export const SAMPLE_SESSIONS = 34;

/**
 * The days the goals of the day were reached, one string per week, Monday
 * first: `1` is a day done, `0` a day missed. 72 of the 84 days are done.
 */
export const SAMPLE_HABITS = [
  "1101101",
  "1111011",
  "1110111",
  "1010110",
  "1111101",
  "1111111",
  "1101111",
  "1111110",
  "1111111",
  "1011111",
  "1111011",
  "1111111",
] as const;

/** 72 of 84 days, rounded. */
export const SAMPLE_CONSISTENCY_PERCENT = 86;

/** The name of a workout of the example, as a key of the dictionary. */
export type SampleWorkoutKey =
  | "landing.upperBody"
  | "landing.lowerBody"
  | "landing.fullBody"
  | "landing.lightRecovery"
  | "landing.stretching"
  | "landing.lightCardio";

export type SampleIntensityKey =
  | "landing.intensityLight"
  | "landing.intensityMedium"
  | "landing.intensityHigh";

/** One day of the sample week: what was eaten and what was trained. */
export type SampleDay = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  /** The workout of the day, or `null` on a day of rest. */
  workout: {
    nameKey: SampleWorkoutKey;
    exercises: number;
    minutes: number;
    intensityKey: SampleIntensityKey;
  } | null;
};

/** The targets of every day of the example. */
export const SAMPLE_TARGETS = {
  calories: SAMPLE_CALORIE_TARGET,
  protein: 120,
  carbs: 210,
  fat: 60,
} as const;

/** The sample week, Monday first. Four training days, as in the plan. */
export const SAMPLE_WEEK: readonly SampleDay[] = [
  {
    calories: 1820,
    protein: 112,
    carbs: 210,
    fat: 58,
    workout: {
      nameKey: "landing.upperBody",
      exercises: 7,
      minutes: 42,
      intensityKey: "landing.intensityMedium",
    },
  },
  {
    calories: 1760,
    protein: 96,
    carbs: 198,
    fat: 55,
    workout: {
      nameKey: "landing.lightRecovery",
      exercises: 4,
      minutes: 20,
      intensityKey: "landing.intensityLight",
    },
  },
  {
    calories: 1905,
    protein: 121,
    carbs: 220,
    fat: 60,
    workout: {
      nameKey: "landing.lowerBody",
      exercises: 6,
      minutes: 45,
      intensityKey: "landing.intensityMedium",
    },
  },
  {
    calories: 1690,
    protein: 88,
    carbs: 190,
    fat: 52,
    workout: {
      nameKey: "landing.stretching",
      exercises: 5,
      minutes: 15,
      intensityKey: "landing.intensityLight",
    },
  },
  {
    calories: 2010,
    protein: 118,
    carbs: 240,
    fat: 62,
    workout: {
      nameKey: "landing.fullBody",
      exercises: 8,
      minutes: 50,
      intensityKey: "landing.intensityHigh",
    },
  },
  {
    calories: 2240,
    protein: 84,
    carbs: 280,
    fat: 78,
    workout: {
      nameKey: "landing.lightCardio",
      exercises: 4,
      minutes: 30,
      intensityKey: "landing.intensityLight",
    },
  },
  {
    calories: 1780,
    protein: 105,
    carbs: 205,
    fat: 57,
    workout: null,
  },
];
