/**
 * The spoken messages of the coach.
 *
 * The messages are stored locally, in every supported language, and are short
 * enough to be understood while the user is exercising. A model is never used
 * to translate them: the coach must work without a network connection.
 */

/** The languages the coach speaks. */
export type CoachLocale = "vi" | "en";

/**
 * The message of a rule, in the two languages of AIVO.
 */
export type CoachMessages = Record<CoachLocale, string>;

/**
 * The messages of every rule of the coach.
 *
 * A key that is missing from a language falls back to the Vietnamese message,
 * so a missing translation degrades into a spoken message instead of silence.
 */
export const FEEDBACK_MESSAGES: Record<string, CoachMessages> = {
  // The generic coach messages.
  coach_insufficient_depth: {
    en: "Go a little deeper.",
    vi: "Hạ thấp thêm một chút.",
  },
  coach_too_fast: {
    en: "Slow down.",
    vi: "Chậm lại.",
  },
  coach_keep_back_neutral: {
    en: "Keep your back neutral.",
    vi: "Giữ lưng thẳng.",
  },
  coach_move_back: {
    en: "Move back so your full body is visible.",
    vi: "Lùi lại để toàn bộ cơ thể nằm trong khung hình.",
  },
  coach_position_side: {
    en: "Position the camera to your side.",
    vi: "Đặt camera sang bên hông của bạn.",
  },
  coach_hold_position: {
    en: "Hold that position.",
    vi: "Giữ nguyên tư thế.",
  },
  coach_good_rep: {
    en: "Good rep.",
    vi: "Tốt lắm.",
  },
  coach_set_complete: {
    en: "Set complete.",
    vi: "Hoàn thành hiệp.",
  },
  coach_rest: {
    en: "Rest for {seconds} seconds.",
    vi: "Nghỉ {seconds} giây.",
  },
  coach_one_more: {
    en: "One more rep.",
    vi: "Thêm một rep nữa.",
  },

  // The squat rules.
  squat_insufficient_depth: {
    en: "Go a little lower.",
    vi: "Hạ thấp thêm một chút.",
  },
  squat_excessive_lean: {
    en: "Keep your chest up.",
    vi: "Giữ ngực hướng lên.",
  },
  squat_heel_lift: {
    en: "Keep your heels on the floor.",
    vi: "Giữ gót chân sát sàn.",
  },
  squat_knee_alignment: {
    en: "Push your knees outward.",
    vi: "Đẩy đầu gối nhẹ ra ngoài.",
  },
  squat_incomplete_lockout: {
    en: "Stand up all the way.",
    vi: "Đứng thẳng hẳn lên.",
  },

  // The push-up rules.
  push_up_insufficient_depth: {
    en: "Go a little lower.",
    vi: "Hạ thấp thêm một chút.",
  },
  push_up_sagging_hip: {
    en: "Tighten your hips.",
    vi: "Siết hông của bạn.",
  },

  // The bicep curl rules.
  bicep_curl_insufficient_flexion: {
    en: "Curl a little higher.",
    vi: "Cuốn tay cao hơn một chút.",
  },
  bicep_curl_swinging: {
    en: "Keep your arm still.",
    vi: "Giữ cánh tay đứng yên.",
  },

  // The lunge rules.
  lunge_insufficient_depth: {
    en: "Go a little lower.",
    vi: "Hạ thấp thêm một chút.",
  },
  lunge_knee_alignment: {
    en: "Push your knees outward.",
    vi: "Đẩy đầu gối nhẹ ra ngoài.",
  },

  // The shoulder press rules.
  shoulder_press_insufficient_height: {
    en: "Press a little higher.",
    vi: "Đẩy cao hơn một chút.",
  },
  shoulder_press_asymmetry: {
    en: "Press both arms equally.",
    vi: "Đẩy cả hai tay đều nhau.",
  },

  // The plank rules.
  plank_hip_sagging: {
    en: "Lift your hips.",
    vi: "Nâng hông lên.",
  },

  // The glute bridge rules.
  glute_bridge_uneven_hips: {
    en: "Lift both hips evenly.",
    vi: "Nâng hai bên hông đều nhau.",
  },

  // The hip hinge rules.
  hip_hinge_squatting: {
    en: "Push your hips back, keep your knees soft.",
    vi: "Đẩy hông ra sau, chỉ chùng gối nhẹ.",
  },

  // The calf raise rules.
  calf_raise_uneven: {
    en: "Rise evenly on both feet.",
    vi: "Nhón đều cả hai chân.",
  },
  calf_raise_bent_knees: {
    en: "Keep your legs straight.",
    vi: "Giữ chân thẳng.",
  },

  // The wall sit rules.
  wall_sit_too_high: {
    en: "Slide a little lower.",
    vi: "Hạ người thấp thêm một chút.",
  },
  wall_sit_leaning_forward: {
    en: "Press your back against the wall.",
    vi: "Áp lưng sát vào tường.",
  },

  // The sit-up rules.
  sit_up_straight_legs: {
    en: "Keep your knees bent.",
    vi: "Giữ gối co lại.",
  },

  // The superman rules.
  superman_too_high: {
    en: "Lift a little less, protect your lower back.",
    vi: "Nâng thấp hơn một chút để bảo vệ lưng dưới.",
  },

  // The knee push-up rules.
  knee_push_up_hip_bend: {
    en: "Keep your body straight from shoulders to knees.",
    vi: "Giữ thân thẳng từ vai tới gối.",
  },

  // The lateral raise rules.
  lateral_raise_too_high: {
    en: "Stop at shoulder height.",
    vi: "Dừng ở ngang vai.",
  },
  lateral_raise_asymmetry: {
    en: "Raise both arms equally.",
    vi: "Nâng hai tay đều nhau.",
  },

  // The tricep dip rules.
  tricep_dip_leaning_forward: {
    en: "Keep your chest up.",
    vi: "Giữ ngực hướng lên.",
  },

  // The inverted row rules.
  inverted_row_asymmetry: {
    en: "Pull with both arms equally.",
    vi: "Kéo cả hai tay đều nhau.",
  },

  // The single-leg glute bridge rules.
  single_leg_glute_bridge_uneven_hips: {
    en: "Lift both hips evenly.",
    vi: "Nâng hai bên hông đều nhau.",
  },

  // The farmer carry rules.
  farmer_carry_leaning: {
    en: "Stand up straight.",
    vi: "Đứng thẳng lưng.",
  },

  // The torso twist rules.
  torso_twist_asymmetry: {
    en: "Turn equally to both sides.",
    vi: "Xoay đều cả hai bên.",
  },

  // The jumping jack rules.
  jumping_jack_asymmetry: {
    en: "Open both arms equally.",
    vi: "Mở cả hai tay đều nhau.",
  },

  // The high knees rules.
  high_knees_leaning_back: {
    en: "Keep your body upright.",
    vi: "Giữ thân thẳng.",
  },

  // The plank shoulder tap rules.
  plank_shoulder_tap_hip_sagging: {
    en: "Lift your hips.",
    vi: "Nâng hông lên.",
  },
};

/**
 * The message of a rule, in the given language.
 *
 * A rule without a message falls back to a generic coach message, so the
 * coach never stays silent because of a missing translation.
 */
export function feedbackMessage(
  ruleId: string,
  locale: CoachLocale,
): string {
  const message = FEEDBACK_MESSAGES[ruleId];

  if (message) {
    return message[locale] ?? message.vi;
  }

  return FEEDBACK_MESSAGES.coach_keep_back_neutral?.[locale] ?? "";
}

/**
 * Replace the placeholders of a message.
 */
export function formatMessage(
  message: string,
  vars: Record<string, string | number> = {},
): string {
  return message.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = vars[key];

    return value === undefined ? match : String(value);
  });
}
