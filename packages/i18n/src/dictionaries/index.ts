import { a11y } from "./a11y";
import { analysis } from "./analysis";
import { app } from "./app";
import { auth } from "./auth";
import { body } from "./body";
import { coach } from "./coach";
import { coachGuide } from "./coach-guide";
import { common } from "./common";
import { dashboard } from "./dashboard";
import { engineCopy } from "./engine-copy";
import { errors } from "./errors";
import { foodPages } from "./food-pages";
import { landing } from "./landing";
import { legal } from "./legal";
import { mobile } from "./mobile";
import { mobileStitch } from "./mobile-stitch";
import { missions } from "./missions";
import { nav } from "./nav";
import { navigation } from "./navigation";
import { nutrition } from "./nutrition";
import { onboarding } from "./onboarding";
import { plan } from "./plan";
import { referral } from "./referral";
import { report } from "./report";
import { schedule } from "./schedule";
import { settings } from "./settings";
import { subscription } from "./subscription";
import { userInfo } from "./user-info";
import { webCoach } from "./web-coach";
import { webDashboard } from "./web-dashboard";
import { webPlan } from "./web-plan";
import { weeklyReport } from "./weekly-report";

/**
 * The Vietnamese dictionary.
 *
 * Vietnamese is the default locale of AIVO, so its dictionary is the source
 * of truth for the keys.
 */
export const vi = {
  ...common.vi,
  ...errors.vi,
  ...auth.vi,
  ...app.vi,
  ...nav.vi,
  ...navigation.vi,
  ...settings.vi,
  ...body.vi,
  ...a11y.vi,
  ...landing.vi,
  ...nutrition.vi,
  ...onboarding.vi,
  ...mobile.vi,
  ...mobileStitch.vi,
  ...coach.vi,
  ...coachGuide.vi,
  ...analysis.vi,
  ...dashboard.vi,
  ...engineCopy.vi,
  ...missions.vi,
  ...weeklyReport.vi,
  ...schedule.vi,
  ...subscription.vi,
  ...plan.vi,
  ...report.vi,
  ...foodPages.vi,
  ...legal.vi,
  ...referral.vi,
  ...userInfo.vi,
  ...webCoach.vi,
  ...webDashboard.vi,
  ...webPlan.vi,
};

/** Every translation key of AIVO. */
export type TranslationKey = keyof typeof vi;

/**
 * The English dictionary.
 *
 * The type annotation is the enforcement: the object has to carry every key
 * of the Vietnamese dictionary and may not carry any other, so the two
 * languages cannot drift apart.
 */
export const en: Record<TranslationKey, string> = {
  ...common.en,
  ...errors.en,
  ...auth.en,
  ...app.en,
  ...nav.en,
  ...navigation.en,
  ...settings.en,
  ...body.en,
  ...a11y.en,
  ...landing.en,
  ...nutrition.en,
  ...onboarding.en,
  ...mobile.en,
  ...mobileStitch.en,
  ...coach.en,
  ...coachGuide.en,
  ...analysis.en,
  ...dashboard.en,
  ...engineCopy.en,
  ...missions.en,
  ...weeklyReport.en,
  ...schedule.en,
  ...subscription.en,
  ...plan.en,
  ...report.en,
  ...foodPages.en,
  ...legal.en,
  ...referral.en,
  ...userInfo.en,
  ...webCoach.en,
  ...webDashboard.en,
  ...webPlan.en,
};

/**
 * The dictionaries, keyed by locale.
 */
export const dictionaries: Record<"vi" | "en", Record<TranslationKey, string>> = {
  vi,
  en,
};
