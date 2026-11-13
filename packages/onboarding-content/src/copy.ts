import type { OnboardingStep } from "@aivo/types";

/**
 * The copy of the onboarding flow.
 *
 * The questions and their supporting text live here so the Web and the Mobile
 * client ask the same thing in the same words. Only the layout differs.
 */

/** The title of every step. */
export const STEP_TITLES: Record<OnboardingStep, string> = {
  WELCOME: "Let’s build a plan around your life.",
  PRIMARY_GOAL: "What’s your main goal right now?",
  BASIC_PROFILE: "A few basics about you",
  BODY_PROFILE: "Tell us where you’re starting",
  ACTIVITY_LEVEL: "What does a normal day look like?",
  TRAINING_EXPERIENCE: "How experienced are you with training?",
  WORKOUT_LOCATION: "Where and how you train",
  WORKOUT_FREQUENCY: "How much time can you give it?",
  NUTRITION_INTRO: "Nutrition is the other half",
  NUTRITION_STYLE: "How do you prefer to eat?",
  LIFESTYLE: "How do you live through the week?",
  REVIEW: "Here’s what we’ve learned",
};

/** The supporting text of every step. */
export const STEP_LEADS: Partial<Record<OnboardingStep, string>> = {
  PRIMARY_GOAL:
    "You can change this later. AIVO starts with what matters most to you now.",
  BASIC_PROFILE:
    "We use this to improve your nutrition and activity estimates.",
  WORKOUT_FREQUENCY:
    "Choose what fits your real schedule, not your perfect week.",
  NUTRITION_STYLE: "Only the modes AIVO can really plan for are listed.",
  LIFESTYLE:
    "This helps AIVO place your training in a day that actually exists.",
  REVIEW: "Correct anything that doesn’t look right before the plan is built.",
};
/** The explanation of why AIVO asks, shown next to the question. */
export const STEP_CONTEXT: Partial<Record<OnboardingStep, string>> = {
  PRIMARY_GOAL:
    "Your goal decides how hard your plan pushes and where it lets you rest.",
  BASIC_PROFILE:
    "Age and body measurements let AIVO estimate your energy needs and set realistic targets.",
  BODY_PROFILE:
    "Your starting point is the reference every later progress check is measured against.",
  ACTIVITY_LEVEL:
    "How much you move on a normal day changes how much energy your plan should budget.",
  TRAINING_EXPERIENCE:
    "Your experience decides how complex the exercises are and how much detail the instructions need.",
  WORKOUT_LOCATION:
    "A plan you cannot do where you actually are is not a plan.",
  WORKOUT_FREQUENCY:
    "A schedule you can keep is worth more than a perfect one you abandon in week two.",
  NUTRITION_STYLE:
    "How you like to eat decides what your daily targets look like in practice.",
  LIFESTYLE:
    "Sleep and schedule shape when your training fits into a normal day.",
  REVIEW: "Everything AIVO will base your first plan on, in one place.",
};

/** The labels of the multi choice groups of a step. */
export const FIELDSET_LABELS: Record<string, string> = {
  workoutLocations: "Where do you usually want to train?",
  availableEquipment: "What can you train with?",
  workoutPreferences: "What do you enjoy training?",
};
