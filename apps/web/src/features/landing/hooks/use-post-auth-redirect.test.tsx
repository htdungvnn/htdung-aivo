import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { usePostAuthRedirect } from "./use-post-auth-redirect";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
}));

/**
 * Render the hook with the given authentication state.
 */
function renderHook(isAuthenticated: boolean) {
  function Probe() {
    usePostAuthRedirect(isAuthenticated);
    return null;
  }

  render(<Probe />);
}

describe("usePostAuthRedirect", () => {
  beforeEach(() => {
    replace.mockReset();
    window.history.replaceState({}, "", "/");
  });

  it("sends a visitor who just signed in to the signed-in area", () => {
    window.history.replaceState({}, "", "/?isNewUser=true");

    renderHook(true);

    expect(replace).toHaveBeenCalledWith("/home");
  });

  it("keeps an ordinary visit of the landing page", () => {
    renderHook(true);

    expect(replace).not.toHaveBeenCalled();
  });

  it("waits for the session before it redirects", () => {
    window.history.replaceState({}, "", "/?isNewUser=true");

    renderHook(false);

    expect(replace).not.toHaveBeenCalled();
  });

  it("redirects a visitor whose sign-in reported an existing account", () => {
    window.history.replaceState({}, "", "/?isNewUser=false");

    renderHook(true);

    expect(replace).toHaveBeenCalledWith("/home");
  });
});
