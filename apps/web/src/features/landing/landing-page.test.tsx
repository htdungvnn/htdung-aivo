import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LandingPage } from "@/src/features/landing/landing-page";

const { getSessionMock } = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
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

describe("LandingPage", () => {
  beforeEach(() => {
    getSessionMock.mockReset();
    // The API is not reachable during the unit test, so the visitor stays
    // signed out.
    getSessionMock.mockRejectedValue(new Error("offline"));
  });

  it("uses a single headline for the page", () => {
    render(<LandingPage />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("speaks Vietnamese by default", () => {
    render(<LandingPage />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /sức khoẻ của bạn\.\s*một kế hoạch\.\s*xây quanh bạn\./i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /ít đoán bừa\. thích ứng nhiều hơn\./i,
      }),
    ).toBeInTheDocument();
  });

  it("states the product promise in the hero", () => {
    render(<LandingPage />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /sức khoẻ của bạn\.\s*một kế hoạch\.\s*xây quanh bạn\./i,
      }),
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
      screen.getByRole("heading", { name: /ít đoán bừa\. thích ứng nhiều hơn\./i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /một trợ lý ai hiểu kế hoạch của bạn\./i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /cùng nhau hoạt động\./i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /thấy nhiều hơn con số trên cân\./i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /không phải kế hoạch cho .* là kế hoạch cho bạn\./i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /xây cho cuộc sống thật\. và đồ ăn thật của bạn\./i,
      }),
    ).toBeInTheDocument();
  });

  it("does not invent social proof", () => {
    render(<LandingPage />);

    const body = document.body.textContent ?? "";
    expect(body).not.toMatch(/users? joined/i);
    expect(body).not.toMatch(/rated/i);
    expect(body).not.toMatch(/\b\d[\d.,]*\+?\s*(users|members|downloads)\b/i);
    expect(body).not.toMatch(/người dùng đã/i);
    expect(body).not.toMatch(/\d[\d.,]*\+?\s*(người dùng|thành viên)\b/i);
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

  it("offers a skip link to the main content", () => {
    render(<LandingPage />);

    expect(
      screen.getByRole("link", { name: /bỏ qua để tới nội dung/i }),
    ).toHaveAttribute("href", "#main");
  });
});
