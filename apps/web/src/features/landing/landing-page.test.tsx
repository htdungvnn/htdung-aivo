import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LandingPage } from "@/src/features/landing/landing-page";

const { getSessionMock, getBillingPlansMock } = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  getBillingPlansMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

vi.mock("@/src/features/auth/api", () => ({
  getSession: getSessionMock,
  logout: vi.fn(),
  requestOtp: vi.fn(),
  verifyOtp: vi.fn(),
  AuthApiError: class AuthApiError extends Error {},
}));

vi.mock("@/src/features/billing/api", () => ({
  getBillingPlans: getBillingPlansMock,
}));

const HEADLINE = /sức khỏe & vóc dáng tối ưu\.\s*được điều chỉnh riêng cho bạn mỗi ngày\./i;

describe("LandingPage", () => {
  beforeEach(() => {
    getSessionMock.mockReset();
    // The API is not reachable during the unit test, so the visitor stays
    // signed out and the catalogue of the plans is not read.
    getSessionMock.mockRejectedValue(new Error("offline"));
    getBillingPlansMock.mockReset();
    getBillingPlansMock.mockReturnValue(new Promise(() => {}));
  });

  it("uses a single headline for the page", () => {
    render(<LandingPage />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("speaks Vietnamese by default", () => {
    render(<LandingPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: HEADLINE }),
    ).toBeInTheDocument();
  });

  it("states the product promise in the hero", () => {
    render(<LandingPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: HEADLINE }),
    ).toBeInTheDocument();
  });

  it("sends an unauthenticated visitor to the login screen", () => {
    render(<LandingPage />);

    expect(screen.getAllByTestId("hero-primary-cta")[0]).toHaveAttribute(
      "href",
      "/login",
    );
    expect(screen.getAllByTestId("download-cta")[0]).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("shows the sections that explain the product", () => {
    render(<LandingPage />);

    expect(
      screen.getByRole("heading", {
        name: /ứng dụng thể hình quốc tế không hiểu lối sống việt\. aivo thì có\./i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /công nghệ phục vụ sức khỏe, đơn giản hoá từng phút trong ngày\./i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /bắt đầu miễn phí\. nâng cấp khi bạn cần\./i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /sẵn sàng thay đổi vóc dáng ngay hôm nay\?/i }),
    ).toBeInTheDocument();
  });

  it("shows the sections in the order of the navigation", () => {
    render(<LandingPage />);

    // The menu bar promises an order. A link of the menu must point at a
    // section that comes after the section of the previous link, so the page
    // and the menu never tell the visitor two different stories.
    const order = ["#differences", "#features", "#pricing", "#download"];

    const positions = order.map((anchor) => {
      const section = document.querySelector(anchor);

      expect(section, `${anchor} is missing`).not.toBeNull();

      // The sections are siblings of the same parent, so their order in the
      // document is the order a visitor reads them in.
      return Array.from(
        section!.parentElement!.children,
      ).indexOf(section!);
    });

    for (let index = 1; index < positions.length; index += 1) {
      expect(positions[index]).toBeGreaterThan(positions[index - 1]!);
    }
  });

  it("links the pricing from the navigation", () => {
    render(<LandingPage />);

    expect(
      screen
        .getAllByRole("link", { name: "Bảng giá" })
        .every((link) => link.getAttribute("href") === "#pricing"),
    ).toBe(true);
  });

  it("states the real numbers of the product", () => {
    render(<LandingPage />);

    const body = document.body.textContent ?? "";
    // The library of the Vietnamese dishes and the catalogue of the
    // exercises are the real size of the content of AIVO.
    expect(body).toContain("81");
    expect(body).toContain("22");
  });

  it("does not invent social proof", () => {
    render(<LandingPage />);

    const body = document.body.textContent ?? "";
    expect(body).not.toMatch(/users? joined/i);
    expect(body).not.toMatch(/rated/i);
    expect(body).not.toMatch(/\b\d[\d.,]*\+?\s*(users|members|downloads)\b/i);
    expect(body).not.toMatch(/người dùng đã/i);
    expect(body).not.toMatch(/\d[\d.,]*\+?\s*(người dùng|thành viên)\b/i);
    // The page never claims a plan is the most popular: there is no data.
    expect(body).not.toMatch(/phổ biến nhất|most popular/i);
  });

  it("does not promise a nutrition database that is not built yet", () => {
    render(<LandingPage />);

    const body = document.body.textContent ?? "";
    expect(body).not.toMatch(/nutrition database/i);
    expect(body).not.toMatch(/knows every (dish|food)/i);
  });

  it("does not make medical claims", () => {
    render(<LandingPage />);

    const body = document.body.textContent ?? "";
    expect(body).not.toMatch(/diagnos/i);
    expect(body).not.toMatch(/cure|treats? (your )?disease/i);
    expect(body).not.toMatch(/chẩn đoán|chữa bệnh/i);
  });

  it("does not offer a download of an unpublished app", () => {
    render(<LandingPage />);

    // The mobile app is not published yet, so the page offers the web app
    // and never links a store.
    const storeLinks = Array.from(document.querySelectorAll("a")).filter(
      (link) => /apps\.apple\.com|play\.google\.com/i.test(
        link.getAttribute("href") ?? "",
      ),
    );

    expect(storeLinks).toHaveLength(0);
  });

  it("promises the trial with the number of days of the catalogue", async () => {
    getBillingPlansMock.mockResolvedValue({
      checkoutAvailable: false,
      plans: [
        {
          plan: "FREE",
          priceVersion: "TEST_FREE",
          currency: "VND",
          monthlyPriceVnd: 0,
          annualPriceVnd: 0,
          // A number the catalogue of AIVO does not use, so the test proves
          // the hero reads the server.
          trialDays: 9,
          entitlements: [],
        },
      ],
    });

    render(<LandingPage />);

    expect(await screen.findByTestId("hero-trial")).toHaveTextContent(
      "Dùng thử Pro 9 ngày • Không cần thẻ",
    );
  });

  it("makes no trial promise while the catalogue is unknown", () => {
    render(<LandingPage />);

    expect(screen.queryByTestId("hero-trial")).not.toBeInTheDocument();
  });

  it("shows the pricing after the sections that show the value", () => {
    render(<LandingPage />);

    const headings = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent ?? "");
    const pricing = headings.findIndex((text) =>
      /bắt đầu miễn phí\. nâng cấp khi bạn cần\./i.test(text),
    );
    const differences = headings.findIndex((text) =>
      /ứng dụng thể hình quốc tế không hiểu lối sống việt\./i.test(text),
    );
    const features = headings.findIndex((text) =>
      /công nghệ phục vụ sức khỏe/i.test(text),
    );

    // The pricing comes after the value sections.
    expect(pricing).toBeGreaterThan(differences);
    expect(pricing).toBeGreaterThan(features);
  });

  it("offers a skip link to the main content", () => {
    render(<LandingPage />);

    expect(
      screen.getByRole("link", { name: /bỏ qua để tới nội dung/i }),
    ).toHaveAttribute("href", "#main");
  });
});
