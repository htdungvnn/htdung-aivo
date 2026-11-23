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

const HEADLINE = /sức khỏe của bạn\.\s*tốt hơn\s*mỗi ngày\./i;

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
    expect(
      screen.getByRole("heading", {
        name: /một kế hoạch\. luôn điều chỉnh theo bạn\./i,
      }),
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
    expect(screen.getAllByTestId("final-cta-primary")[0]).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("shows the sections that explain the product", () => {
    render(<LandingPage />);

    expect(
      screen.getByRole("heading", {
        name: /một kế hoạch\. luôn điều chỉnh theo bạn\./i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /không chỉ trả lời\.\s*hiểu kế hoạch của bạn\./i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /ăn và tập, chung một kế hoạch\./i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /thấy nhiều hơn con số trên cân\./i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /không phải kế hoạch cho ai đó\.\s*mà là dành cho bạn\./i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /món việt bạn thích\.\s*kế hoạch bạn cần\./i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /bắt đầu miễn phí\. nâng cấp khi bạn cần\./i,
      }),
    ).toBeInTheDocument();
  });

  it("shows the sections in the order of the navigation", () => {
    render(<LandingPage />);

    // The menu bar promises an order. A link of the menu must point at a
    // section that comes after the section of the previous link, so the page
    // and the menu never tell the visitor two different stories.
    const order = [
      "#how-it-works",
      "#ai-coach",
      "#features",
      "#progress",
      "#vietnam-food",
      "#pricing",
    ];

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

  it("labels the numbers of its charts as an example", () => {
    render(<LandingPage />);

    expect(screen.getAllByText("Dữ liệu minh hoạ").length).toBeGreaterThan(0);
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
      "Dùng thử AIVO Pro 9 ngày sau khi thiết lập. Không cần thẻ.",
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
    const nutrition = headings.findIndex((text) =>
      /ăn và tập, chung một kế hoạch\./i.test(text),
    );
    const progress = headings.findIndex((text) =>
      /thấy nhiều hơn con số trên cân\./i.test(text),
    );

    // The pricing comes after the value sections, and the progress dashboard
    // and the personalization close the page before the call to action.
    expect(pricing).toBeGreaterThan(nutrition);
    expect(pricing).toBeGreaterThan(progress);
  });

  it("offers a skip link to the main content", () => {
    render(<LandingPage />);

    expect(
      screen.getByRole("link", { name: /bỏ qua để tới nội dung/i }),
    ).toHaveAttribute("href", "#main");
  });
});
