import { copyText, copyTextList, type Locale } from "@aivo/i18n";
import type {
  WeeklyReport,
  WeeklyReportDetailLevel,
  WeeklyReportPreferences,
} from "@aivo/types";

/**
 * The rendering of the weekly report email.
 *
 * The email is the only place where the report is written as prose on the
 * server: the clients render the numbers themselves. The email therefore
 * follows the locale of the user.
 *
 * The email is responsive, works without JavaScript and carries a plain text
 * fallback. The important information never depends on an image: a wellness
 * report is often read on a lock screen, where an image is not loaded.
 */

/** The copy of the email, in one language. */
export type WeeklyReportEmailCopy = {
  /** The language of the email. */
  locale: "vi" | "en";
  /** The subject of the email. */
  subject: string;
  /** The preheader of the email. */
  preheader: string;
  /** The label of the week. */
  week: string;
  /** The label of the training section. */
  workout: string;
  /** The label of the nutrition section. */
  nutrition: string;
  /** The label of the missions section. */
  missions: string;
  /** The label of the recovery section. */
  recovery: string;
  /** The label of the goal section. */
  goal: string;
  /** The label of the consistency score. */
  score: string;
  /** The label of the sessions. */
  sessions: string;
  /** The label of the average calories. */
  calories: string;
  /** The label of the average protein. */
  protein: string;
  /** The label of the logged days. */
  loggedDays: string;
  /** The label of the streak. */
  streak: string;
  /** The label of the progress towards the goal. */
  progress: string;
  /** The call to action of the email. */
  cta: string;
  /** The line under the call to action. */
  footer: string;
  /** The line that tells the user the report is available in the app. */
  appHint: string;
  /** The copy of a metric that was never recorded. */
  noData: string;
};

/** The copy of the email in Vietnamese. */
const VI_COPY: WeeklyReportEmailCopy = {
  locale: "vi",
  subject: "Báo cáo tuần của bạn trên AIVO",
  preheader: "Báo cáo tuần của bạn đã sẵn sàng.",
  week: "TUẦN",
  workout: "TẬP LUYỆN",
  nutrition: "DINH DƯỠNG",
  missions: "NHIỆM VỤ",
  recovery: "HỒI PHỤC",
  goal: "MỤC TIÊU",
  score: "ĐIỂM NHẤT QUÁN",
  sessions: "buổi tập",
  calories: "Calo trung bình",
  protein: "Protein trung bình",
  loggedDays: "ngày đã ghi",
  streak: "NGÀY LIÊN TỤC",
  progress: "Đã hoàn thành",
  cta: "XEM BÁO CÁO ĐẦY ĐỦ",
  footer: "Bạn nhận email này vì đã bật báo cáo tuần trong AIVO.",
  appHint: "Mở AIVO để xem báo cáo đầy đủ, gồm biểu đồ và mục tiêu tuần tới.",
  noData: "Chưa có dữ liệu",
};

/** The copy of the email in English. */
const EN_COPY: WeeklyReportEmailCopy = {
  locale: "en",
  subject: "Your AIVO weekly report",
  preheader: "Your weekly report is ready.",
  week: "WEEK",
  workout: "WORKOUT",
  nutrition: "NUTRITION",
  missions: "MISSIONS",
  recovery: "RECOVERY",
  goal: "GOAL",
  score: "CONSISTENCY SCORE",
  sessions: "sessions",
  calories: "Average calories",
  protein: "Average protein",
  loggedDays: "days logged",
  streak: "DAY STREAK",
  progress: "completed",
  cta: "VIEW FULL REPORT",
  footer: "You receive this email because the weekly report is enabled in AIVO.",
  appHint:
    "Open AIVO to see the full report, with the charts and the targets of next week.",
  noData: "No data",
};

/**
 * The copy of the email for a locale.
 */
export function weeklyReportEmailCopy(locale: "vi" | "en"): WeeklyReportEmailCopy {
  return locale === "en" ? EN_COPY : VI_COPY;
}

/**
 * The address the email links to.
 *
 * The deep link opens the report inside the app, and the web link opens it in
 * the browser. Neither link carries a secret.
 */
export type WeeklyReportEmailLinks = {
  /** The link to the web app. */
  web: string;
  /** The deep link to the mobile app. */
  app: string;
};

/**
 * Build the subject of the email.
 *
 * The subject states the strongest fact of the week, exactly like the
 * headline of the report.
 */
export function buildWeeklyReportSubject(
  report: WeeklyReport,
  copy: WeeklyReportEmailCopy,
): string {
  if (report.workout.completedSessions > 0) {
    return `🔥 ${copy.subject} — ${report.workout.completedSessions} ${copy.sessions}`;
  }

  if (report.missions.currentStreak > 0) {
    return `🔥 ${copy.subject} — ${report.missions.currentStreak} ${copy.streak.toLowerCase()}`;
  }

  return `🔥 ${copy.subject}`;
}

/**
 * Build the text of the email.
 *
 * The plain text fallback carries the same information as the HTML, so a
 * client that refuses the HTML still shows the report.
 */
export function buildWeeklyReportText(
  report: WeeklyReport,
  copy: WeeklyReportEmailCopy,
  links: WeeklyReportEmailLinks,
): string {
  const lines: string[] = [];

  lines.push(copyText(copy.locale, report.content.headline));
  lines.push("");
  lines.push(
    `${copy.week} ${report.periodStart} – ${report.periodEnd}`,
  );
  lines.push("");

  const summary = copyTextList(copy.locale, report.content.summary);

  if (summary) {
    lines.push(summary);
    lines.push("");
  }

  lines.push(`${copy.workout}: ${formatSessions(report, copy)}`);
  lines.push(`${copy.nutrition}: ${formatNutrition(report, copy)}`);
  lines.push(`${copy.missions}: ${formatMissions(report, copy)}`);

  if (report.score.score !== null) {
    lines.push(`${copy.score}: ${report.score.score}/100`);
  }

  if (report.goal.progressPercent !== null) {
    lines.push(
      `${copy.goal}: ${Math.round(report.goal.progressPercent * 100)}% ${copy.progress}`,
    );
  }

  lines.push("");
  lines.push(`${copy.cta}: ${links.web}`);
  lines.push(copy.appHint);
  lines.push("");
  lines.push(copy.footer);
  lines.push("AIVO");

  return lines.join("\n");
}

/**
 * Build the HTML of the email.
 *
 * The layout is a table of one column, because a table is the only layout a
 * mail client of a phone renders reliably. The width never exceeds 600
 * pixels and every value is readable without an image.
 */
export function buildWeeklyReportHtml(
  report: WeeklyReport,
  copy: WeeklyReportEmailCopy,
  links: WeeklyReportEmailLinks,
): string {
  const rows: string[] = [];

  const summary = copyTextList(copy.locale, report.content.summary);

  if (summary) {
    rows.push(row(copy.workout, summary));
  }

  rows.push(row(copy.workout, formatSessions(report, copy)));
  rows.push(row(copy.nutrition, formatNutrition(report, copy)));
  rows.push(row(copy.missions, formatMissions(report, copy)));

  if (report.score.score !== null) {
    rows.push(row(copy.score, `${report.score.score}/100`));
  }

  if (report.goal.progressPercent !== null) {
    rows.push(
      row(
        copy.goal,
        `${Math.round(report.goal.progressPercent * 100)}% ${copy.progress}`,
      ),
    );
  }

  const insightBlocks = report.content.insights
    .slice(0, 3)
    .map(
      (insight) => `
        <tr><td style="padding:12px 0;border-top:1px solid #e8ecef">
          <p style="margin:0 0 4px;font:600 15px/1.4 -apple-system,Segoe UI,Roboto,sans-serif;color:#0f1c2e">${escapeHtml(copyText(copy.locale, insight.title))}</p>
          <p style="margin:0;font:400 14px/1.5 -apple-system,Segoe UI,Roboto,sans-serif;color:#4a5768">${escapeHtml(copyText(copy.locale, insight.message))}</p>
        </td></tr>`,
    )
    .join("");

  return `<!doctype html>
<html lang="${copy.locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${escapeHtml(buildWeeklyReportSubject(report, copy))}</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f8">
<div style="display:none;font-size:1px;color:#f4f6f8;max-height:0;overflow:hidden">${escapeHtml(copy.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4f6f8">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:16px">
<tr><td style="padding:28px 24px 8px">
<p style="margin:0 0 4px;font:600 12px/1.4 -apple-system,Segoe UI,Roboto,sans-serif;letter-spacing:.08em;color:#1c9c72">${escapeHtml(copy.week)} ${escapeHtml(report.periodStart)} – ${escapeHtml(report.periodEnd)}</p>
<h1 style="margin:0;font:700 22px/1.3 -apple-system,Segoe UI,Roboto,sans-serif;color:#0f1c2e">${escapeHtml(copyText(copy.locale, report.content.headline))}</h1>
</td></tr>
<tr><td style="padding:12px 24px 8px">
<p style="margin:0;font:400 15px/1.6 -apple-system,Segoe UI,Roboto,sans-serif;color:#4a5768">${escapeHtml(summary)}</p>
</td></tr>
<tr><td style="padding:8px 24px 4px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows.join("")}
</table>
</td></tr>
${insightBlocks}
<tr><td style="padding:20px 24px 28px">
<a href="${escapeHtml(links.app)}" style="display:inline-block;background:#1c9c72;color:#ffffff;font:600 15px/1 -apple-system,Segoe UI,Roboto,sans-serif;padding:14px 22px;border-radius:999px;text-decoration:none">${escapeHtml(copy.cta)}</a>
<p style="margin:16px 0 0;font:400 13px/1.5 -apple-system,Segoe UI,Roboto,sans-serif;color:#6b7889">${escapeHtml(copy.appHint)}</p>
</td></tr>
<tr><td style="padding:0 24px 24px">
<p style="margin:0;font:400 12px/1.5 -apple-system,Segoe UI,Roboto,sans-serif;color:#8a94a3">${escapeHtml(copy.footer)}</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

/**
 * One row of the summary of the email.
 */
function row(label: string, value: string): string {
  return `<tr><td style="padding:10px 0;border-top:1px solid #e8ecef">
<p style="margin:0 0 2px;font:600 11px/1.4 -apple-system,Segoe UI,Roboto,sans-serif;letter-spacing:.06em;color:#6b7889">${escapeHtml(label)}</p>
<p style="margin:0;font:400 15px/1.5 -apple-system,Segoe UI,Roboto,sans-serif;color:#0f1c2e">${escapeHtml(value)}</p>
</td></tr>`;
}

/**
 * The training of the week, as the email shows it.
 */
function formatSessions(
  report: WeeklyReport,
  copy: WeeklyReportEmailCopy,
): string {
  const sessions = `${report.workout.completedSessions} ${copy.sessions}`;

  if (report.workout.plannedSessions === null) {
    return sessions;
  }

  return `${sessions} / ${report.workout.plannedSessions}`;
}

/**
 * The nutrition of the week, as the email shows it.
 */
function formatNutrition(
  report: WeeklyReport,
  copy: WeeklyReportEmailCopy,
): string {
  const parts: string[] = [];

  parts.push(
    report.nutrition.averageCalories === null
      ? copy.noData
      : `${copy.calories}: ${Math.round(report.nutrition.averageCalories)}`,
  );

  parts.push(
    report.nutrition.averageProteinGrams === null
      ? copy.noData
      : `${copy.protein}: ${Math.round(report.nutrition.averageProteinGrams)} g`,
  );

  parts.push(`${report.nutrition.loggedDays} ${copy.loggedDays}`);

  return parts.join(" · ");
}

/**
 * The missions of the week, as the email shows it.
 */
function formatMissions(
  report: WeeklyReport,
  copy: WeeklyReportEmailCopy,
): string {
  return `${report.missions.completedMissions} / ${report.missions.totalMissions} · ${report.missions.currentStreak} ${copy.streak.toLowerCase()}`;
}

/**
 * Escape the text that goes into the HTML of the email.
 *
 * The report carries the wording of the model, so every value that goes into
 * the HTML is escaped.
 */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * The report of the user, reduced to what the email shows.
 *
 * The `MINIMAL` level only says that the report is ready: a lock screen must
 * never show the weight or the calories of the user.
 *
 * Every sentence of the result is already written: the email is rendered on
 * the server, outside of any app, so it carries its own copy and it never
 * leaves a descriptor behind.
 */
export function selectEmailContent(
  report: WeeklyReport,
  preferences: WeeklyReportPreferences,
  locale: Locale,
): {
  headline: string;
  summary: string;
  insights: WeeklyReport["content"]["insights"];
} {
  if (preferences.detailLevel === "MINIMAL") {
    return {
      headline: copyText(locale, report.content.headline),
      summary: "",
      insights: [],
    };
  }

  if (preferences.detailLevel === "SUMMARY") {
    return {
      headline: copyText(locale, report.content.headline),
      summary: copyTextList(locale, report.content.summary),
      insights: report.content.insights.slice(0, 1),
    };
  }

  return {
    headline: copyText(locale, report.content.headline),
    summary: copyTextList(locale, report.content.summary),
    insights: report.content.insights,
  };
}

/**
 * The detail level of the email of a report.
 */
export type { WeeklyReportDetailLevel };
