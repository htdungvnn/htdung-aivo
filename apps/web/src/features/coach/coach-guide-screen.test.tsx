import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CoachGuideScreen } from "./coach-guide-screen";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/coach/guide",
}));

describe("the guide of the camera", () => {
  it("shows the standard angle of the selected exercise", () => {
    render(<CoachGuideScreen />);

    // The squat is tracked from the side.
    expect(screen.getByTestId("coach-guide-preferred-view")).toHaveTextContent(
      "Bên trái",
    );
  });

  it("shows the camera the exercise should be filmed with", () => {
    render(<CoachGuideScreen />);

    expect(screen.getByTestId("coach-guide-camera")).toHaveTextContent(
      "Camera sau",
    );
  });

  it("shows the steps of the setup of the camera", () => {
    render(<CoachGuideScreen />);

    expect(
      screen.getByText(
        "Lùi lại cho tới khi toàn bộ cơ thể nằm trong khung hình.",
      ),
    ).toBeInTheDocument();
  });

  it("shows the start and the bottom position of the movement", () => {
    render(<CoachGuideScreen />);

    expect(screen.getByTestId("coach-guide-start")).toHaveTextContent(
      "Đứng thẳng, chân rộng bằng vai, ngón chân hơi xoay ra.",
    );
    expect(screen.getByTestId("coach-guide-bottom")).toHaveTextContent(
      "Hạ hông xuống, đầu gối thẳng hướng ngón chân.",
    );
  });

  it("shows exactly the mistakes the coach corrects", () => {
    render(<CoachGuideScreen />);

    expect(
      screen.getByTestId("coach-guide-mistake-squat_knee_alignment"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("coach-guide-mistake-squat_excessive_lean"),
    ).toBeInTheDocument();
  });

  it("shows the standard range of the movement", () => {
    render(<CoachGuideScreen />);

    expect(screen.getByTestId("coach-guide-measurement")).toHaveTextContent(
      "Từ 160° đến 100°",
    );
  });

  it("changes the guide when another exercise is chosen", async () => {
    const user = userEvent.setup();

    render(<CoachGuideScreen />);

    await user.click(screen.getByTestId("coach-guide-exercise-BICEP_CURL"));

    expect(screen.getByTestId("coach-guide-preferred-view")).toHaveTextContent(
      "Chính diện",
    );
    expect(screen.getByTestId("coach-guide-camera")).toHaveTextContent(
      "Camera trước",
    );
    expect(screen.getByTestId("coach-guide-mistake-bicep_curl_swinging")).toBeInTheDocument();
  });

  it("points at the app, because the camera only runs on a device", () => {
    render(<CoachGuideScreen />);

    expect(screen.getByTestId("coach-guide-open-session")).toHaveAttribute(
      "href",
      "/plan/workout",
    );
  });
});
