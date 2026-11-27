/**
 * The copy of the guide of the exercises.
 *
 * The guide is the screen the user reads before a session: it shows the
 * muscles the movement trains, the phases of the movement, the mistakes the
 * coach corrects and the place the phone goes.
 *
 * The copy lives here and nowhere else, so a screen of the app and a screen
 * of the web app read the same words. Every sentence exists in both
 * languages: the dictionary of the app is typed, so a missing English
 * sentence is a failure of the build.
 *
 * The mistakes carry a title and a body: the title names the mistake and
 * the body says what it costs, because a warning the reader does not
 * understand is a warning the reader ignores.
 */

export const coachGuide = {
  vi: {
    "coach.guide.aiBadge": "AI Pose Detection",
    "coach.guide.family.lowerBody": "Thân dưới & Đùi",
    "coach.guide.family.upperBody": "Thân trên & Vai",
    "coach.guide.family.core": "Core & Thân giữa",
    "coach.guide.angle.front": "Chính diện",
    "coach.guide.angle.frontDiagonal": "Chéo trước",
    "coach.guide.angle.leftSide": "Hông (90°)",
    "coach.guide.angle.rightSide": "Hông (90°)",
    "coach.guide.camera.title": "GÓC QUAY CAMERA KHUYẾN NGHỊ",
    "coach.guide.camera.hint": "Khoảng cách 1,5m",
    "coach.guide.camera.angleLabel": "Góc nhìn ngang 90°",
    "coach.guide.camera.angleLabel.front": "Góc nhìn chính diện",
    "coach.guide.camera.angleLabel.frontDiagonal": "Góc nhìn chéo trước",
    "coach.guide.phase.start.tag": "Góc hông 180°",
    "coach.guide.phase.bottom.tag": "Độ sâu ≤ 90°",
    "coach.guide.phase.lockout.tag": "Lockout",
    "coach.guide.mistake.squat_excessive_lean.body":
      "Gây áp lực sai lệch lên vùng lưng dưới thay vì cơ đùi.",
    "coach.guide.mistake.squat_heel_lift.body":
      "Làm dồn trọng tâm về mũi chân, dễ gây quá tải khớp gối.",
    "coach.guide.mistake.squat_knee_alignment.body":
      "Cần chủ động mở đùi ra theo hướng mũi chân khi hạ hông.",
    "coach.guide.mistake.squat_incomplete_lockout.body":
      "Chưa siết mở hông trọn vẹn, làm giảm hiệu quả của bài tập.",
    "coach.guide.mistake.push_up_sagging_hip.body":
      "Hông chùng xuống làm toàn bộ trọng lượng dồn vào vai.",
    "coach.guide.mistake.bicep_curl_swinging.body":
      "Cánh tay đung đưa theo, cơ nhị đầu không nhận tải.",
    "coach.guide.mistake.lunge_knee_alignment.body":
      "Đầu gối lệch vào trong, cần mở đùi theo hướng mũi chân.",
    "coach.guide.mistake.shoulder_press_asymmetry.body":
      "Một bên cao hơn bên kia, cân bằng tải cho hai vai.",
    "coach.guide.mistake.plank_hip_sagging.body":
      "Hông chùng xuống làm mất trạng thái thẳng của thân.",
    "coach.guide.mistake.glute_bridge_uneven_hips.body":
      "Một bên hông thấp hơn, cân bằng lực đẩy của hai chân.",
    "coach.guide.mistake.hip_hinge_squatting.body":
      "Gập gối thay vì đẩy hông ra sau, cơ hông không nhận tải.",
    "coach.guide.mistake.calf_raise_uneven.body":
      "Hai gót không nhấn đều nhau, cân bằng sức bật.",
    "coach.guide.mistake.calf_raise_bent_knees.body":
      "Chùm gối làm giảm hiệu quả của bài nhón gót.",
    "coach.guide.mistake.wall_sit_too_high.body":
      "Đùi không song song sàn, giảm tải cho cơ đùi.",
    "coach.guide.mistake.wall_sit_leaning_forward.body":
      "Nghiêng người ra trước, cơ đùi không nhận đủ tải.",
    "coach.guide.mistake.sit_up_straight_legs.body":
      "Duỗi thẳng chân khi nâng người, cơ bụng không nhận tải.",
    "coach.guide.mistake.superman_too_high.body":
      "Nâng ngực quá cao, dễ gây áp lực lên vùng lưng dưới.",
    "coach.guide.mistake.knee_push_up_hip_bend.body":
      "Gập hông làm mất đường thẳng của thân.",
    "coach.guide.mistake.lateral_raise_too_high.body":
      "Nâng tay quá cao, gây căng cơ thang vai.",
    "coach.guide.mistake.lateral_raise_asymmetry.body":
      "Hai tay không nâng đều nhau, cân bằng tải cho hai vai.",
    "coach.guide.mistake.tricep_dip_leaning_forward.body":
      "Ngả người về trước, cơ triceps không nhận đủ tải.",
    "coach.guide.mistake.inverted_row_asymmetry.body":
      "Hai tay không kéo đều nhau, cân bằng lực kéo.",
    "coach.guide.mistake.single_leg_glute_bridge_uneven_hips.body":
      "Hông không ngang nhau, cân bằng lực đẩy của một chân.",
    "coach.guide.mistake.farmer_carry_leaning.body":
      "Thân nghiêng khi đi, giữ thân thẳng để tải đều hai bên.",
    "coach.guide.mistake.torso_twist_asymmetry.body":
      "Xoay thân không đều hai bên, mở rộng biên độ xoay.",
    "coach.guide.mistake.jumping_jack_asymmetry.body":
      "Hai tay không mở đều nhau, cân bằng nhịp mở.",
    "coach.guide.mistake.high_knees_leaning_back.body":
      "Ngả người ra sau, giữ thân thẳng trong khi chạy.",
    "coach.guide.mistake.plank_shoulder_tap_hip_sagging.body":
      "Hông chùng xuống khi chạm vai, giữ thân thẳng.",
  },
  en: {
    "coach.guide.aiBadge": "AI Pose Detection",
    "coach.guide.family.lowerBody": "Lower body & thighs",
    "coach.guide.family.upperBody": "Upper body & shoulders",
    "coach.guide.family.core": "Core & midsection",
    "coach.guide.angle.front": "Front",
    "coach.guide.angle.frontDiagonal": "Front diagonal",
    "coach.guide.angle.leftSide": "Side (90°)",
    "coach.guide.angle.rightSide": "Side (90°)",
    "coach.guide.camera.title": "RECOMMENDED CAMERA ANGLE",
    "coach.guide.camera.hint": "1.5m away",
    "coach.guide.camera.angleLabel": "Side view at 90°",
    "coach.guide.camera.angleLabel.front": "Front view",
    "coach.guide.camera.angleLabel.frontDiagonal": "Front diagonal view",
    "coach.guide.phase.start.tag": "Hip angle 180°",
    "coach.guide.phase.bottom.tag": "Depth ≤ 90°",
    "coach.guide.phase.lockout.tag": "Lockout",
    "coach.guide.mistake.squat_excessive_lean.body":
      "Shifts the load onto the lower back instead of the thighs.",
    "coach.guide.mistake.squat_heel_lift.body":
      "Pushes the weight onto the toes and overloads the knee joint.",
    "coach.guide.mistake.squat_knee_alignment.body":
      "Push the thighs open toward the toes as you lower.",
    "coach.guide.mistake.squat_incomplete_lockout.body":
      "The hips are not fully locked out, so the exercise loses its effect.",
    "coach.guide.mistake.push_up_sagging_hip.body":
      "The hips sag and the whole load lands on the shoulders.",
    "coach.guide.mistake.bicep_curl_swinging.body":
      "The arms swing, so the biceps stop doing the work.",
    "coach.guide.mistake.lunge_knee_alignment.body":
      "The knee drifts inward; push it toward the toes.",
    "coach.guide.mistake.shoulder_press_asymmetry.body":
      "One side goes higher, so the load is uneven between the shoulders.",
    "coach.guide.mistake.plank_hip_sagging.body":
      "The hips sag and the body loses its straight line.",
    "coach.guide.mistake.glute_bridge_uneven_hips.body":
      "One hip sits lower; balance the push of both legs.",
    "coach.guide.mistake.hip_hinge_squatting.body":
      "The knees bend instead of the hips pushing back, so the glutes stay idle.",
    "coach.guide.mistake.calf_raise_uneven.body":
      "The heels do not push evenly; balance the push.",
    "coach.guide.mistake.calf_raise_bent_knees.body":
      "Bent knees take the work away from the calves.",
    "coach.guide.mistake.wall_sit_too_high.body":
      "The thighs are not parallel to the floor, so the quads work less.",
    "coach.guide.mistake.wall_sit_leaning_forward.body":
      "Leaning forward takes the load off the quads.",
    "coach.guide.mistake.sit_up_straight_legs.body":
      "Straight legs keep the work out of the abs.",
    "coach.guide.mistake.superman_too_high.body":
      "Lifting the chest too high puts pressure on the lower back.",
    "coach.guide.mistake.knee_push_up_hip_bend.body":
      "Bent hips break the straight line of the body.",
    "coach.guide.mistake.lateral_raise_too_high.body":
      "Raising the arms too high strains the trapezius.",
    "coach.guide.mistake.lateral_raise_asymmetry.body":
      "The arms do not rise evenly; balance the load on both shoulders.",
    "coach.guide.mistake.tricep_dip_leaning_forward.body":
      "Leaning forward takes the load off the triceps.",
    "coach.guide.mistake.inverted_row_asymmetry.body":
      "The arms do not pull evenly; balance the pull.",
    "coach.guide.mistake.single_leg_glute_bridge_uneven_hips.body":
      "The hips are not level; balance the push.",
    "coach.guide.mistake.farmer_carry_leaning.body":
      "The body leans while walking; keep it upright to share the load.",
    "coach.guide.mistake.torso_twist_asymmetry.body":
      "The twist is uneven; widen the range of the rotation.",
    "coach.guide.mistake.jumping_jack_asymmetry.body":
      "The arms do not open evenly; balance the rhythm.",
    "coach.guide.mistake.high_knees_leaning_back.body":
      "The body leans back; keep the trunk upright while running.",
    "coach.guide.mistake.plank_shoulder_tap_hip_sagging.body":
      "The hips sag during the tap; keep the body straight.",
  },
};
