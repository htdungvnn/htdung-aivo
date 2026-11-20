import { describe, expect, it } from "vitest";

import {
  EXERCISE_CATALOGUE,
  EXERCISE_DIFFICULTIES,
  EXERCISE_EQUIPMENT,
  EXERCISE_GUIDES,
} from "@aivo/coach-content";
import { en, vi } from "@aivo/i18n";

import { bottomCueKey, mistakeCueKey, startCueKey } from "../guide-view-model";

describe("the copy of the exercise catalogue", () => {
  const dictionaries = { vi, en } as Record<string, Record<string, string>>;

  it("names and describes every exercise in both languages", () => {
    for (const metadata of Object.values(EXERCISE_CATALOGUE)) {
      for (const [locale, dictionary] of Object.entries(dictionaries)) {
        expect(dictionary[metadata.nameKey], `${locale} ${metadata.nameKey}`).toBeTruthy();
        expect(dictionary[metadata.descriptionKey], `${locale} ${metadata.descriptionKey}`).toBeTruthy();
      }
    }
  });

  it("guides every exercise and every mistake in both languages", () => {
    for (const guide of Object.values(EXERCISE_GUIDES)) {
      const keys = [
        startCueKey(guide),
        bottomCueKey(guide),
        ...guide.mistakeCueIds.map(mistakeCueKey),
      ];

      for (const [locale, dictionary] of Object.entries(dictionaries)) {
        for (const key of keys) {
          expect(dictionary[key], `${locale} ${key}`).toBeTruthy();
        }
      }
    }
  });

  it("labels every difficulty and every piece of equipment in both languages", () => {
    for (const [locale, dictionary] of Object.entries(dictionaries)) {
      for (const difficulty of EXERCISE_DIFFICULTIES) {
        expect(dictionary[`coach.difficulty.${difficulty}`], locale).toBeTruthy();
      }

      for (const item of EXERCISE_EQUIPMENT) {
        expect(dictionary[`coach.equipment.${item}`], locale).toBeTruthy();
      }

      expect(dictionary["coach.equipment.none"], locale).toBeTruthy();
    }
  });
});

/**
 * The copy of the coach must exist in both languages.
 *
 * The coach screens used to hardcode their Vietnamese strings, so the
 * English locale was broken on those screens. The test pins the English
 * sentence of every string the coach shows.
 */
describe("the copy of the coach", () => {
  it("has an English sentence for the exercise names", () => {
    expect(en["coach.exercise.SHOULDER_PRESS.name"]).toBe("Shoulder press");
    expect(en["coach.exercise.SQUAT.name"]).toBe("Squat");
    expect(en["coach.exercise.LUNGE.name"]).toBe("Lunge");
    expect(en["coach.exercise.PUSH_UP.name"]).toBe("Push-up");
    expect(en["coach.exercise.BICEP_CURL.name"]).toBe("Bicep curl");
    expect(en["coach.exercise.PLANK.name"]).toBe("Plank");
  });

  it("has an English sentence for the camera hints", () => {
    expect(en["coach.exercise.hint.side"]).toBe(
      "Place the camera at your side",
    );
    expect(en["coach.exercise.hint.front"]).toBe(
      "Place the camera in front of you",
    );
  });

  it("has an English sentence for the session messages", () => {
    expect(en["coach.session.saved"]).toContain("recorded");
    expect(en["coach.session.savedOffline"]).toContain("device");
  });

  it("has an English sentence for the camera failures", () => {
    expect(en["coach.camera.unavailable"]).toContain("camera");
    expect(en["coach.camera.permissionNeeded"]).toContain("camera");
    expect(en["coach.motion.failed"]).toContain("movement");
  });

  it("has an English sentence for the recovery factors", () => {
    expect(en["coach.factor.recent_session_load"]).toBe("Recently trained");
    expect(en["coach.factor.recent_training"]).toBe("Training streak");
    expect(en["coach.factor.reported_soreness"]).toBe("Tight muscles");
    expect(en["coach.factor.reported_energy"]).toBe("Low energy");
    expect(en["coach.factor.short_sleep"]).toBe("Not enough sleep");
    expect(en["coach.factor.protein_target_missed"]).toBe("Not enough protein");
    expect(en["coach.factor.nutrition_off_track"]).toBe("Nutrition off track");
    expect(en["coach.factor.calorie_target_missed"]).toBe("Over the calories");
  });

  it("keeps the Vietnamese sentence of the coach", () => {
    expect(vi["coach.exercise.SHOULDER_PRESS.name"]).toBe("Đẩy vai");
    expect(vi["coach.session.saved"]).toBe(
      "Đã ghi nhận buổi tập. AIVO đang cập nhật trạng thái của bạn.",
    );
    expect(vi["coach.session.savedOffline"]).toBe(
      "Đã lưu buổi tập trên thiết bị. Phần tóm tắt sẽ hiện khi bạn có mạng.",
    );
  });

  it("has an English sentence for the coach entry of the home screen", () => {
    expect(en["mobile.coach.title"]).toBe("AI coach");
  });

  it("has an English sentence for the session history", () => {
    expect(en["coach.session.historyTitle"]).toBe("Workout history");
    expect(en["coach.session.detailTitle"]).toBe("Session detail");
    expect(en["coach.session.historyEmpty"]).toBe("You have not trained yet.");
    expect(en["coach.session.minutes"]).toBe("{minutes} min");
    expect(en["coach.session.issueCount"]).toBe("{count} times");
  });

  it("keeps the Vietnamese sentence of the session history", () => {
    expect(vi["coach.session.historyTitle"]).toBe("Lịch sử buổi tập");
    expect(vi["coach.session.historyEmpty"]).toBe("Bạn chưa có buổi tập nào.");
    expect(vi["coach.session.minutes"]).toBe("{minutes} phút");
  });
});
