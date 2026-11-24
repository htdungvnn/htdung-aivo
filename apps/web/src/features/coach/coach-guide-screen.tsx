"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Camera } from "lucide-react";

import {
  cameraSetupOf,
  EXERCISE_CATALOGUE,
  EXERCISE_PROFILES,
  guideOf,
} from "@aivo/coach-content";
import type { CameraView, ExerciseId } from "@aivo/types";
import type { TranslationKey } from "@aivo/i18n";

import {
  FieldCard,
  FieldEyebrow,
  FieldTitle,
} from "@/src/features/dashboard/components/field-card";
import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The guide of the camera.
 *
 * The screen answers the two questions a user has before a session: where do
 * I put the phone, and how does the movement look. The answers come from the
 * profile of the exercise, so the guide never describes an angle the coach
 * does not read, and never a mistake the coach does not correct.
 *
 * The screen shows only what the data supports. The design carried a
 * calibrated distance in metres, a height in centimetres and a count of
 * detected keypoints; AIVO has no calibrated value for them, so the guide
 * shows the steps of the setup and the angles the engine reads.
 */
export function CoachGuideScreen() {
  const { t } = useLocale();

  const exerciseIds = useMemo(
    () => Object.keys(EXERCISE_CATALOGUE) as ExerciseId[],
    [],
  );

  const [selected, setSelected] = useState<ExerciseId>("SQUAT");

  const guide = guideOf(selected);
  const setup = cameraSetupOf(selected);
  const profile = EXERCISE_PROFILES[selected];

  return (
    <div className="flex flex-col gap-6" data-testid="coach-guide">
      <FieldCard>
        <div className="flex flex-col gap-1">
          <FieldEyebrow>{t("web.coach.eyebrow")}</FieldEyebrow>
          <FieldTitle>{t("web.coach.guide.title")}</FieldTitle>
          <p className="text-sm text-muted">{t("web.coach.guide.subtitle")}</p>
        </div>

        <div className="mt-6 flex flex-col gap-2">
          <span className="text-xs font-semibold tracking-wide text-muted">
            {t("web.coach.guide.exerciseTitle")}
          </span>

          <div
            aria-label={t("web.coach.guide.exerciseTitle")}
            className="flex flex-wrap gap-2"
            role="group"
          >
            {exerciseIds.map((exerciseId) => {
              const active = exerciseId === selected;

              return (
                <button
                  aria-pressed={active}
                  className={
                    active
                      ? "min-h-11 rounded-full bg-brand-surface px-4 text-sm font-semibold text-on-brand-surface"
                      : "min-h-11 rounded-full border border-line bg-surface-alt px-4 text-sm font-semibold text-muted transition-colors hover:text-ink"
                  }
                  data-testid={`coach-guide-exercise-${exerciseId}`}
                  key={exerciseId}
                  onClick={() => setSelected(exerciseId)}
                  type="button"
                >
                  {t(`coach.exercise.${exerciseId}.name` as TranslationKey)}
                </button>
              );
            })}
          </div>
        </div>
      </FieldCard>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {setup ? (
          <FieldCard testId="coach-guide-camera">
            <div className="flex flex-col gap-1">
              <FieldEyebrow>{t("web.coach.guide.cameraTitle")}</FieldEyebrow>
              <FieldTitle>
                {t(
                  setup.cameraFacing === "front"
                    ? "web.coach.guide.cameraFacing.front"
                    : "web.coach.guide.cameraFacing.back",
                )}
              </FieldTitle>
            </div>

            <dl className="mt-6 flex flex-col gap-4">
              <Row
                label={t("web.coach.guide.preferredView")}
                testId="coach-guide-preferred-view"
                value={t(viewKey(setup.preferredCameraView))}
              />
              <Row
                label={t("web.coach.guide.supportedViews")}
                testId="coach-guide-supported-views"
                value={setup.supportedCameraViews
                  .map((view) => t(viewKey(view)))
                  .join(", ")}
              />
            </dl>

            {/*
              The steps of the setup are shared by every exercise: the camera
              of a phone is the same camera, whatever the movement it
              watches.
            */}
            <div className="mt-6 flex flex-col gap-3">
              <span className="text-xs font-semibold tracking-wide text-muted">
                {t("web.coach.guide.stepsTitle")}
              </span>

              <ol className="flex flex-col gap-3">
                {setup.steps.map((step, index) => (
                  <li className="flex items-start gap-3" key={step}>
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-surface-alt text-xs font-bold text-brand">
                      {index + 1}
                    </span>
                    <span className="text-sm leading-relaxed text-muted">
                      {t(`coach.guide.camera.step.${step}` as TranslationKey)}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </FieldCard>
        ) : null}

        {guide && profile ? (
          <FieldCard testId="coach-guide-form">
            <div className="flex flex-col gap-1">
              <FieldEyebrow>{t("web.coach.guide.formTitle")}</FieldEyebrow>
              <FieldTitle>
                {t(`coach.exercise.${selected}.name` as TranslationKey)}
              </FieldTitle>
            </div>

            <div className="mt-6 flex flex-col gap-4">
              <Cue
                testId="coach-guide-start"
                title={t("web.coach.guide.startTitle")}
                body={t(`coach.guide.${guide.startCueId}` as TranslationKey)}
              />
              <Cue
                testId="coach-guide-bottom"
                title={t("web.coach.guide.bottomTitle")}
                body={t(`coach.guide.${guide.bottomCueId}` as TranslationKey)}
              />
              <Row
                label={t("web.coach.guide.measurement")}
                testId="coach-guide-measurement"
                value={
                  profile.hold
                    ? t("web.coach.guide.holdMeasurement", {
                        angle: Math.round(profile.holdReferenceAngle ?? 0),
                      })
                    : t("web.coach.guide.measurementValue", {
                        start: Math.round(profile.startAngle),
                        bottom: Math.round(profile.bottomAngle),
                      })
                }
              />
            </div>

            {guide.mistakeCueIds.length === 0 ? null : (
              <div className="mt-6 flex flex-col gap-3">
                <span className="text-xs font-semibold tracking-wide text-muted">
                  {t("web.coach.guide.mistakesTitle")}
                </span>

                <ul className="flex flex-col gap-2">
                  {guide.mistakeCueIds.map((mistakeId) => (
                    <li
                      className="flex items-start gap-2 text-sm leading-relaxed text-muted"
                      data-testid={`coach-guide-mistake-${mistakeId}`}
                      key={mistakeId}
                    >
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-danger"
                      />
                      {t(`coach.guide.${mistakeId}` as TranslationKey)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </FieldCard>
        ) : null}
      </div>

      {/*
        The camera only runs on the device, so the screen points at the app
        instead of opening a preview the browser cannot provide.
      */}
      <FieldCard>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-2xl text-sm leading-relaxed text-muted">
            {t("web.coach.guide.mobileOnly")}
          </p>

          <Link
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] bg-brand px-5 text-sm font-bold text-on-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            data-testid="coach-guide-open-session"
            href="/plan/workout"
          >
            <Camera aria-hidden="true" className="h-4 w-4" strokeWidth={1.8} />
            {t("web.coach.guide.openSession")}
          </Link>
        </div>
      </FieldCard>
    </div>
  );
}

/**
 * One row of a definition.
 */
function Row({
  label,
  value,
  testId,
}: {
  label: string;
  value: string;
  testId?: string;
}) {
  return (
    <div className="flex flex-col gap-1" data-testid={testId}>
      <dt className="text-xs font-semibold tracking-wide text-muted">
        {label}
      </dt>
      <dd className="text-[1.0625rem] font-semibold text-ink">{value}</dd>
    </div>
  );
}

/**
 * One cue of the movement.
 */
function Cue({
  title,
  body,
  testId,
}: {
  title: string;
  body: string;
  testId?: string;
}) {
  return (
    <div className="flex flex-col gap-1" data-testid={testId}>
      <dt className="text-xs font-semibold tracking-wide text-muted">
        {title}
      </dt>
      <dd className="text-[1.0625rem] leading-relaxed text-ink">{body}</dd>
    </div>
  );
}

/**
 * The key of the label of an angle of the camera.
 */
function viewKey(view: CameraView): TranslationKey {
  return `web.coach.guide.view.${view}` as TranslationKey;
}
