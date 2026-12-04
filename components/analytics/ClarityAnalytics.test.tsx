// @vitest-environment jsdom

import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Clarity from "@microsoft/clarity";

vi.mock("@microsoft/clarity", () => ({
  default: {
    init: vi.fn(),
    consentV2: vi.fn(),
  },
}));

describe("ClarityAnalytics", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_CLARITY_PROJECT_ID", "test-project-id");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("does not initialize without consent", async () => {
    const { default: ClarityAnalytics } = await import("./ClarityAnalytics");

    render(<ClarityAnalytics hasConsent={false} />);

    expect(Clarity.init).not.toHaveBeenCalled();
    expect(Clarity.consentV2).not.toHaveBeenCalled();
  });

  it("initializes when consent is granted", async () => {
    const { default: ClarityAnalytics } = await import("./ClarityAnalytics");

    render(<ClarityAnalytics hasConsent={true} />);

    expect(Clarity.init).toHaveBeenCalledWith("test-project-id");
    expect(Clarity.consentV2).toHaveBeenCalledWith({
      ad_Storage: "denied",
      analytics_Storage: "granted",
    });
  });

  it("does not initialize without a project ID", async () => {
    vi.stubEnv("NEXT_PUBLIC_CLARITY_PROJECT_ID", "");

    const { default: ClarityAnalytics } = await import("./ClarityAnalytics");

    render(<ClarityAnalytics hasConsent={true} />);

    expect(Clarity.init).not.toHaveBeenCalled();
  });

  it("does not initialize twice", async () => {
    const { default: ClarityAnalytics } = await import("./ClarityAnalytics");

    const { unmount } = render(<ClarityAnalytics hasConsent={true} />);

    unmount();

    render(<ClarityAnalytics hasConsent={true} />);

    expect(Clarity.init).toHaveBeenCalledTimes(1);
  });

  it("revokes consent when permission is withdrawn", async () => {
    const { default: ClarityAnalytics } = await import("./ClarityAnalytics");

    const { rerender } = render(<ClarityAnalytics hasConsent={true} />);

    rerender(<ClarityAnalytics hasConsent={false} />);

    expect(Clarity.consentV2).toHaveBeenLastCalledWith({
      ad_Storage: "denied",
      analytics_Storage: "denied",
    });
  });
});
