// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import RootLayout from "./layout";

vi.mock("next/font/google", () => ({
  Inter: () => ({ variable: "font-inter" }),
  Montserrat: () => ({ variable: "font-montserrat" }),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const FOCUSABLE = "a[href], button:not([disabled]), input, select, textarea";

describe("RootLayout", () => {
  it("makes the cookie banner the first keyboard stop on the page", () => {
    const html = renderToStaticMarkup(
      <RootLayout params={Promise.resolve({})}>
        <button type="button">Page content</button>
      </RootLayout>,
    );
    const page = new DOMParser().parseFromString(html, "text/html");

    const focusable = Array.from(page.body.querySelectorAll(FOCUSABLE));
    const banner = page.querySelector(
      'section[aria-labelledby="cookie-banner-title"]',
    );
    const bannerStops = focusable.filter((element) =>
      banner?.contains(element),
    );

    expect(banner).not.toBeNull();
    expect(focusable.slice(0, bannerStops.length)).toEqual(bannerStops);
    expect(focusable[bannerStops.length]).toHaveTextContent(
      "Skip to main content",
    );
  });
});
