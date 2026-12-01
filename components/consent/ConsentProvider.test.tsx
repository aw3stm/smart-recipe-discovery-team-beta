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

let ConsentProvider: typeof import("./ConsentProvider").default;
let useConsent: typeof import("./ConsentProvider").useConsent;

function TestComponent() {
  const { consent, acceptConsent, rejectConsent } = useConsent();

  return (
    <>
      <p>{consent}</p>
      <button onClick={acceptConsent}>Accept</button>
      <button onClick={rejectConsent}>Reject</button>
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

describe("ConsentProvider", () => {
  beforeEach(async () => {
    localStorage.clear();
    vi.resetModules();

    const consentModule = await import("./ConsentProvider");

    ConsentProvider = consentModule.default;
    useConsent = consentModule.useConsent;
  });

  it("starts without consent", () => {
    renderProvider();

    expect(screen.getByText("pending")).toBeInTheDocument();
  });

  it("allows the user to accept consent", () => {
    renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "Accept" }));

    expect(screen.getByText("accepted")).toBeInTheDocument();
    expect(localStorage.getItem("flavorcraft-consent")).toBe("accepted");
  });

  it("allows the user to reject consent", () => {
    renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "Reject" }));

    expect(screen.getByText("rejected")).toBeInTheDocument();
    expect(localStorage.getItem("flavorcraft-consent")).toBe("rejected");
  });

  it("loads previously accepted consent", () => {
    localStorage.setItem("flavorcraft-consent", "accepted");

    renderProvider();

    expect(screen.getByText("accepted")).toBeInTheDocument();
  });

  it("loads previously rejected consent", () => {
    localStorage.setItem("flavorcraft-consent", "rejected");

    renderProvider();

    expect(screen.getByText("rejected")).toBeInTheDocument();
  });

  it("allows the user to withdraw consent", () => {
    renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));

    expect(screen.getByText("rejected")).toBeInTheDocument();
    expect(localStorage.getItem("flavorcraft-consent")).toBe("rejected");
  });

  it("does not accept invalid stored consent", () => {
    localStorage.setItem("flavorcraft-consent", "invalid");

    renderProvider();

    expect(screen.getByText("pending")).toBeInTheDocument();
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
    } finally {
      spy.mockRestore();
    }
  });
});
