import { describe, expect, it } from "vitest";

import { en, vi } from "@aivo/i18n";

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
    expect(vi["coach.exercise.SHOULDER_PRESS.name"]).toBe("Nút cỏ vai");
    expect(vi["coach.session.saved"]).toBe(
      "Buổi tập đã được ghi nhận. Trạng thái của bạn đang được cập nhật.",
    );
    expect(vi["coach.session.savedOffline"]).toBe(
      "Buổi tập đã được ghi nhận trên thiết bị. Phần tóm tắt sẽ có khi bạn có mạng.",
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
