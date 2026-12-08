// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import type { ReactNode } from "react";

vi.mock("@microsoft/clarity", () => ({
  default: {
    init: vi.fn(),
    consentV2: vi.fn(),
  },
}));

const STORAGE_KEY = "flavorcraft-consent";

const DEFAULT_PREFERENCES = {
  necessary: true,
  functional: false,
  analytics: false,
  marketing: false,
} as const;

const ACCEPTED_PREFERENCES = {
  ...DEFAULT_PREFERENCES,
  analytics: true,
};

let ConsentProvider: typeof import("./ConsentProvider").default;
let useConsent: typeof import("./ConsentProvider").useConsent;

function TestComponent() {
  const {
    consent,
    preferences,
    acceptConsent,
    rejectConsent,
    savePreferences,
    storageError,
  } = useConsent();

  return (
    <>
      <p>{consent}</p>

      <p>Analytics: {String(preferences.analytics)}</p>
      <p>Necessary: {String(preferences.necessary)}</p>
      <p>Functional: {String(preferences.functional)}</p>
      <p>Marketing: {String(preferences.marketing)}</p>
      <p>Storage error: {String(storageError)}</p>

      <button onClick={acceptConsent}>Accept</button>
      <button onClick={rejectConsent}>Reject</button>

      <button
        onClick={() =>
          savePreferences({
            ...DEFAULT_PREFERENCES,
            analytics: true,
          })
        }
      >
        Enable analytics
      </button>

      <button onClick={() => savePreferences(DEFAULT_PREFERENCES)}>
        Disable analytics
      </button>

      <button
        onClick={() =>
          savePreferences({
            necessary: true,
            functional: true,
            analytics: false,
            marketing: true,
          })
        }
      >
        Enable unsupported categories
      </button>
    </>
  );
}

function TestProvider({ children }: { children: ReactNode }) {
  return <ConsentProvider>{children}</ConsentProvider>;
}

function renderProvider() {
  return render(
    <TestProvider>
      <TestComponent />
    </TestProvider>,
  );
}

function readStoredConsent() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
}

describe("ConsentProvider", () => {
  beforeEach(async () => {
    localStorage.clear();

    //Clear the revocation cookie between tests.
    document.cookie = "flavorcraft-consent-revoked=; Max-Age=0; Path=/";

    vi.resetModules();
    vi.clearAllMocks();

    const consentModule = await import("./ConsentProvider");

    ConsentProvider = consentModule.default;
    useConsent = consentModule.useConsent;
  });

  it("starts without consent", () => {
    renderProvider();

    expect(screen.getByText("pending")).toBeInTheDocument();
    expect(screen.getByText("Analytics: false")).toBeInTheDocument();
  });

  it("keeps necessary cookies enabled", () => {
    renderProvider();

    expect(screen.getByText("Necessary: true")).toBeInTheDocument();
  });

  it("allows the user to accept consent", () => {
    renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "Accept" }));

    expect(screen.getByText("accepted")).toBeInTheDocument();
    expect(screen.getByText("Analytics: true")).toBeInTheDocument();

    expect(readStoredConsent()).toEqual({
      consent: "accepted",
      preferences: ACCEPTED_PREFERENCES,
    });
  });

  it("allows the user to reject consent", () => {
    renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "Reject" }));

    expect(screen.getByText("rejected")).toBeInTheDocument();
    expect(screen.getByText("Analytics: false")).toBeInTheDocument();

    expect(readStoredConsent()).toEqual({
      consent: "rejected",
      preferences: DEFAULT_PREFERENCES,
    });
  });

  // Previously accepted consent must not automatically enable analytics.
  it("requires fresh analytics consent after reload", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        consent: "accepted",
        preferences: ACCEPTED_PREFERENCES,
      }),
    );

    renderProvider();

    expect(screen.getByText("pending")).toBeInTheDocument();
    expect(screen.getByText("Analytics: false")).toBeInTheDocument();
  });

  it("loads previously rejected consent", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        consent: "rejected",
        preferences: DEFAULT_PREFERENCES,
      }),
    );

    renderProvider();

    expect(screen.getByText("rejected")).toBeInTheDocument();
    expect(screen.getByText("Analytics: false")).toBeInTheDocument();
  });

  it("allows the user to withdraw consent", () => {
    renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));

    expect(screen.getByText("rejected")).toBeInTheDocument();
    expect(screen.getByText("Analytics: false")).toBeInTheDocument();

    expect(readStoredConsent()).toEqual({
      consent: "rejected",
      preferences: DEFAULT_PREFERENCES,
    });
  });

  it("allows the user to save custom analytics preferences", () => {
    renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "Enable analytics" }));

    expect(screen.getByText("custom")).toBeInTheDocument();
    expect(screen.getByText("Analytics: true")).toBeInTheDocument();

    expect(readStoredConsent()).toEqual({
      consent: "custom",
      preferences: ACCEPTED_PREFERENCES,
    });
  });

  it("allows the user to disable analytics through preferences", () => {
    renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "Enable analytics" }));

    fireEvent.click(screen.getByRole("button", { name: "Disable analytics" }));

    expect(screen.getByText("custom")).toBeInTheDocument();
    expect(screen.getByText("Analytics: false")).toBeInTheDocument();

    expect(readStoredConsent()).toEqual({
      consent: "custom",
      preferences: DEFAULT_PREFERENCES,
    });
  });

  // Previously saved analytics preferences require fresh consent.
  it("requires fresh consent for previously saved analytics preferences", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        consent: "custom",
        preferences: ACCEPTED_PREFERENCES,
      }),
    );

    renderProvider();

    expect(screen.getByText("pending")).toBeInTheDocument();
    expect(screen.getByText("Analytics: false")).toBeInTheDocument();
  });

  it("keeps unsupported cookie categories disabled", () => {
    renderProvider();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Enable unsupported categories",
      }),
    );

    expect(screen.getByText("Functional: false")).toBeInTheDocument();
    expect(screen.getByText("Marketing: false")).toBeInTheDocument();

    expect(readStoredConsent()).toEqual({
      consent: "custom",
      preferences: DEFAULT_PREFERENCES,
    });
  });

  it("does not accept invalid stored consent", () => {
    localStorage.setItem(STORAGE_KEY, "invalid");

    renderProvider();

    expect(screen.getByText("pending")).toBeInTheDocument();
    expect(screen.getByText("Analytics: false")).toBeInTheDocument();
  });

  it("does not automatically accept legacy consent", () => {
    localStorage.setItem(STORAGE_KEY, "accepted");

    renderProvider();

    expect(screen.getByText("pending")).toBeInTheDocument();
    expect(screen.getByText("Analytics: false")).toBeInTheDocument();
  });

  it("handles storage read errors", () => {
    const spy = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("Storage unavailable");
      });

    try {
      renderProvider();

      expect(screen.getByText("pending")).toBeInTheDocument();
      expect(screen.getByText("Analytics: false")).toBeInTheDocument();
      expect(screen.getByText("Storage error: true")).toBeInTheDocument();
    } finally {
      spy.mockRestore();
    }
  });

  it("handles storage write errors", () => {
    renderProvider();

    const spy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("Storage unavailable");
      });

    try {
      fireEvent.click(screen.getByRole("button", { name: "Accept" }));

      expect(screen.getByText("pending")).toBeInTheDocument();
      expect(screen.getByText("Analytics: false")).toBeInTheDocument();
      expect(screen.getByText("Storage error: true")).toBeInTheDocument();
    } finally {
      spy.mockRestore();
    }
  });

  //Regression test for failed consent withdrawal.
  it("prevents stale consent from being restored after failed withdrawal", async () => {
    const { unmount } = renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "Accept" }));

    expect(screen.getByText("Analytics: true")).toBeInTheDocument();

    // Simulate both storage operations failing.
    const writeSpy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("Storage write failed");
      });

    const removeSpy = vi
      .spyOn(Storage.prototype, "removeItem")
      .mockImplementation(() => {
        throw new Error("Storage removal failed");
      });

    try {
      fireEvent.click(screen.getByRole("button", { name: "Reject" }));

      expect(screen.getByText("Analytics: false")).toBeInTheDocument();
      expect(screen.getByText("Storage error: true")).toBeInTheDocument();

      //Verify that the previous consent still exists in localStorage.
      expect(readStoredConsent()).toEqual({
        consent: "accepted",
        preferences: ACCEPTED_PREFERENCES,
      });
    } finally {
      writeSpy.mockRestore();
      removeSpy.mockRestore();
    }

    //Simulate a fresh page load.
    unmount();
    vi.resetModules();

    const consentModule = await import("./ConsentProvider");

    ConsentProvider = consentModule.default;
    useConsent = consentModule.useConsent;

    renderProvider();

    //Analytics must remain disabled despite stale stored consent.
    expect(screen.getByText("Analytics: false")).toBeInTheDocument();
    expect(screen.getByText("Storage error: true")).toBeInTheDocument();
  });

  // Regression test for failed storage and cookie writes.
  it("keeps analytics disabled when storage and cookie writes fail", async () => {
    const { unmount } = renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "Accept" }));

    expect(screen.getByText("Analytics: true")).toBeInTheDocument();

    // Simulate failed localStorage writes.
    const writeSpy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("Storage write failed");
      });

    // Simulate failed localStorage removal.
    const removeSpy = vi
      .spyOn(Storage.prototype, "removeItem")
      .mockImplementation(() => {
        throw new Error("Storage removal failed");
      });

    // Simulate silently ignored cookie writes.
    const cookieSpy = vi
      .spyOn(document, "cookie", "set")
      .mockImplementation(() => {});

    try {
      fireEvent.click(screen.getByRole("button", { name: "Reject" }));

      expect(screen.getByText("Analytics: false")).toBeInTheDocument();
      expect(screen.getByText("Storage error: true")).toBeInTheDocument();

      // Verify that stale consent still exists in localStorage.
      expect(readStoredConsent()).toEqual({
        consent: "accepted",
        preferences: ACCEPTED_PREFERENCES,
      });

      expect(cookieSpy).toHaveBeenCalled();
      expect(document.cookie).not.toContain("flavorcraft-consent-revoked=1");

      // Simulate storage becoming available again before reload.
      writeSpy.mockRestore();
      removeSpy.mockRestore();
      cookieSpy.mockRestore();

      // Simulate a fresh page load.
      unmount();
      vi.resetModules();

      const consentModule = await import("./ConsentProvider");

      ConsentProvider = consentModule.default;
      useConsent = consentModule.useConsent;

      renderProvider();

      // Analytics must remain disabled after a full page reload.
      expect(screen.getByText("pending")).toBeInTheDocument();
      expect(screen.getByText("Analytics: false")).toBeInTheDocument();
      expect(screen.getByText("Storage error: false")).toBeInTheDocument();

      // A new explicit consent must enable analytics again.
      fireEvent.click(screen.getByRole("button", { name: "Accept" }));

      expect(screen.getByText("accepted")).toBeInTheDocument();
      expect(screen.getByText("Analytics: true")).toBeInTheDocument();
    } finally {
      writeSpy.mockRestore();
      removeSpy.mockRestore();
      cookieSpy.mockRestore();
    }
  });
});
