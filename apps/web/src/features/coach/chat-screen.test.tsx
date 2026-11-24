import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  CoachConversationScreen,
  CoachNewConversationScreen,
} from "./chat-screen";
import { COACH_CHAT_SAMPLES } from "@aivo/coach-content";

const replace = vi.fn();
const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push }),
}));

const askCoach = vi.fn();
const getConversation = vi.fn();

/** A failure of the API, as the client builds it. */
class FakeApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

vi.mock("./chat-api", () => ({
  askCoach: (input: unknown) => askCoach(input),
  getConversation: (id: string) => getConversation(id),
  listConversations: vi.fn().mockResolvedValue([]),
  sortMessages: <T,>(messages: T[]) => messages,
}));

describe("the chat of the coach", () => {
  beforeEach(() => {
    // jsdom does not lay out the page, so it has no scrolling.
    Element.prototype.scrollIntoView = vi.fn();
    replace.mockReset();
    push.mockReset();
    askCoach.mockReset();
    getConversation.mockReset();
    getConversation.mockResolvedValue({ conversation: {}, messages: [] });
  });

  it("shows the paywall when the quota of questions is used up", async () => {
    askCoach.mockRejectedValue(
      new FakeApiError("BILLING_QUOTA_EXCEEDED", "Quota of the week"),
    );
    const user = userEvent.setup();

    render(<CoachConversationScreen conversationId="conversation-1" />);

    await waitFor(() => {
      expect(getConversation).toHaveBeenCalled();
    });
    await user.type(screen.getByTestId("coach-chat-input"), "Tôi nên ăn gì?");
    await user.click(screen.getByTestId("coach-chat-send"));

    expect(await screen.findByTestId("coach-chat-paywall")).toHaveTextContent(
      "Bạn đã dùng hết mức của tính năng này trong chu kỳ này.",
    );
    // The paywall replaces the error, and the raw message is never shown.
    expect(screen.queryByTestId("coach-chat-error")).toBeNull();
    expect(document.body.textContent).not.toContain("Quota of the week");
  });

  it("shows the paywall on a new conversation when the plan lacks the coach", async () => {
    askCoach.mockRejectedValue(
      new FakeApiError("BILLING_FEATURE_LOCKED", "Locked"),
    );
    const user = userEvent.setup();

    render(<CoachNewConversationScreen initialQuestion="Xin chào" />);

    await user.click(screen.getByTestId("coach-chat-send"));

    expect(await screen.findByTestId("coach-chat-paywall")).toHaveTextContent(
      "Tính năng này cần một gói của AIVO.",
    );

    await user.click(screen.getByRole("button", { name: "Xem các gói" }));
    expect(push).toHaveBeenCalledWith("/profile/subscription");
  });

  it("keeps an ordinary failure as an error", async () => {
    askCoach.mockRejectedValue(new FakeApiError("COACH_INTERNAL_ERROR", "boom"));
    const user = userEvent.setup();

    render(<CoachNewConversationScreen initialQuestion="Xin chào" />);

    await user.click(screen.getByTestId("coach-chat-send"));

    expect(await screen.findByTestId("coach-chat-error")).toBeInTheDocument();
    expect(screen.queryByTestId("coach-chat-paywall")).toBeNull();
  });

  it("offers the starter questions of the coach", () => {
    render(<CoachNewConversationScreen />);

    const samples = screen.getByTestId("coach-chat-samples");

    expect(samples).toBeInTheDocument();
    // The list of the samples is shared with the Mobile app, so the same
    // questions are offered on both platforms.
    for (const sample of COACH_CHAT_SAMPLES) {
      expect(
        screen.getByTestId(`coach-chat-sample-${sample.subject}`),
      ).toBeInTheDocument();
    }
  });

  it("writes the starter question into the field", async () => {
    const user = userEvent.setup();

    render(<CoachNewConversationScreen />);

    await user.click(screen.getByTestId("coach-chat-sample-plan"));

    expect(screen.getByTestId("coach-chat-input")).toHaveValue(
      "Lập kế hoạch tập và ăn cho hôm nay",
    );
  });
});
