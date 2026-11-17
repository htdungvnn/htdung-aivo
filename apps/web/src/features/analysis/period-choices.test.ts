import { describe, expect, it } from "vitest";

import { vi as dictionary } from "@aivo/i18n";

import { ANALYSIS_PERIODS } from "./api";
import { DASHBOARD_PERIODS } from "../dashboard/api";

/**
 * The periods the visitor can choose.
 *
 * The product offers a week and a month. The API still accepts the longer
 * periods, so an old link keeps working; the screens simply never offer them.
 */
describe("the periods of the data", () => {
  it("offers a week and a month on the analysis and on the dashboard", () => {
    expect(ANALYSIS_PERIODS).toEqual(["7d", "30d"]);
    expect(DASHBOARD_PERIODS).toEqual(["7d", "30d"]);
  });

  it("names them as a week and a month", () => {
    expect(dictionary["analysis.period.7d"]).toBe("1 tuần");
    expect(dictionary["analysis.period.30d"]).toBe("1 tháng");
    expect(dictionary["dashboard.period.7d"]).toBe("1 tuần");
    expect(dictionary["dashboard.period.30d"]).toBe("1 tháng");
  });
});
