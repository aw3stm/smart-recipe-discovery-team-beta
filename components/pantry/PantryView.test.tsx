// @vitest-environment jsdom

import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import type { PantryListItem } from "@/types/PantryListItem";
import PantryView from "./PantryView";

const items: PantryListItem[] = [
  {
    id: "1",
    name: "Milk",
    quantity: 2,
    unit: "litres",
    category: "Dairy",
  },
  {
    id: "2",
    name: "Carrots",
    quantity: 500,
    unit: "g",
    category: "Produce",
  },
];

function deferredResponse() {
  let resolve!: (response: Response) => void;

  const promise = new Promise<Response>((resolvePromise) => {
    resolve = resolvePromise;
  });

  return { promise, resolve };
}

const mockFetch = vi.fn<typeof fetch>();

describe("PantryView", () => {
  beforeEach(() => {
    mockFetch.mockReset();
    vi.stubGlobal("fetch", mockFetch);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("displays accessible loading feedback", () => {
    const request = deferredResponse();
    mockFetch.mockReturnValue(request.promise);

    render(<PantryView />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Loading your pantry...",
    );
  });

  it("retrieves and displays pantry ingredients", async () => {
    mockFetch.mockResolvedValue(Response.json({ data: items }));

    render(<PantryView />);

    expect(await screen.findByText("Milk")).toBeInTheDocument();
    expect(screen.getByText("Carrots")).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: "Dairy" })).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Produce" }),
    ).toBeInTheDocument();

    expect(mockFetch).toHaveBeenCalledExactlyOnceWith(
      "/api/pantry",
      expect.objectContaining({
        cache: "no-store",
        credentials: "same-origin",
        signal: expect.any(AbortSignal),
      }),
    );
  });

  it("displays feedback when the pantry is empty", async () => {
    mockFetch.mockResolvedValue(Response.json({ data: [] }));

    render(<PantryView />);

    expect(
      await screen.findByText("Your pantry is empty."),
    ).toBeInTheDocument();
  });

  it("handles HTTP errors", async () => {
    mockFetch.mockResolvedValue(new Response(null, { status: 500 }));

    render(<PantryView />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load your pantry. Please try again.",
    );

    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("handles network failures", async () => {
    mockFetch.mockRejectedValue(new Error("Network unavailable"));

    render(<PantryView />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load your pantry. Please try again.",
    );
  });

  it("handles malformed response envelopes", async () => {
    mockFetch.mockResolvedValue(Response.json({ data: "invalid" }));

    render(<PantryView />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load your pantry. Please try again.",
    );
  });

  it("handles invalid JSON responses", async () => {
    mockFetch.mockResolvedValue(new Response("Invalid JSON", { status: 200 }));

    render(<PantryView />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load your pantry. Please try again.",
    );
  });

  it("provides a login link when authentication expires", async () => {
    mockFetch.mockResolvedValue(new Response(null, { status: 401 }));

    render(<PantryView />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Please log in to access your pantry.",
    );

    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login",
    );

    expect(
      screen.queryByRole("button", { name: "Retry" }),
    ).not.toBeInTheDocument();
  });

  it("successfully retries a failed request", async () => {
    const retryRequest = deferredResponse();

    mockFetch
      .mockRejectedValueOnce(new Error("Network unavailable"))
      .mockReturnValueOnce(retryRequest.promise);

    render(<PantryView />);

    fireEvent.click(await screen.findByRole("button", { name: "Retry" }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "Loading your pantry...",
    );

    await act(async () => {
      retryRequest.resolve(Response.json({ data: items }));
    });

    expect(await screen.findByText("Milk")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("aborts outstanding requests when unmounted", () => {
    const request = deferredResponse();
    mockFetch.mockReturnValue(request.promise);

    const { unmount } = render(<PantryView />);

    const signal = mockFetch.mock.calls[0][1]?.signal;

    expect(signal?.aborted).toBe(false);

    unmount();

    expect(signal?.aborted).toBe(true);
  });

  it("prevents stale requests from overwriting newer data", async () => {
    const staleRequest = deferredResponse();
    const currentRequest = deferredResponse();

    mockFetch
      .mockReturnValueOnce(staleRequest.promise)
      .mockReturnValueOnce(currentRequest.promise);

    render(
      <StrictMode>
        <PantryView />
      </StrictMode>,
    );

    expect(mockFetch.mock.calls[0][1]?.signal?.aborted).toBe(true);

    await act(async () => {
      currentRequest.resolve(Response.json({ data: items }));
    });

    expect(await screen.findByText("Milk")).toBeInTheDocument();

    await act(async () => {
      staleRequest.resolve(Response.json({ data: [] }));
    });

    expect(screen.getByText("Milk")).toBeInTheDocument();

    expect(screen.queryByText("Your pantry is empty.")).not.toBeInTheDocument();
  });
});
