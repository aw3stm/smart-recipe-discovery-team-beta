import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));
import { NextRequest } from "next/server";
import { GET, POST } from "./route";

const FAVORITES_API = "https://v2.api.noroff.dev/recipe-book/favorites";
const RECIPE_ID = "00000000-0000-4000-8000-000000000001";

function request(cookie?: string) {
  return new NextRequest("http://localhost/api/favorites", {
    headers: cookie ? { cookie } : {},
  });
}

beforeEach(() => {
  vi.stubEnv("NOROFF_API_KEY", "key-456");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("GET /api/favorites", () => {
  it("returns the logged-in user's favorite recipes", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: [
          { recipeId: RECIPE_ID, recipe: { id: RECIPE_ID, title: "Pancakes" } },
        ],
        meta: { isLastPage: true, currentPage: 1 },
      }),
    });
    vi.stubGlobal("fetch", mockFetch);

    const response = await GET(request("accessToken=token-123"));

    expect(response.status).toBe(200);

    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await response.json()).toEqual({
      data: [{ id: RECIPE_ID, title: "Pancakes" }],
    });
    expect(mockFetch).toHaveBeenCalledWith(
      `${FAVORITES_API}?page=1&limit=100`,
      {
        cache: "no-store",
        headers: {
          Authorization: "Bearer token-123",
          "X-Noroff-API-Key": "key-456",
        },
      },
    );
  });

  it("returns 401 without calling the API when not logged in", async () => {
    const mockFetch = vi.fn();
    vi.stubGlobal("fetch", mockFetch);

    const response = await GET(request());

    expect(response.status).toBe(401);

    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("returns 500 when the API key is not configured", async () => {
    vi.stubEnv("NOROFF_API_KEY", "");
    const mockFetch = vi.fn();
    vi.stubGlobal("fetch", mockFetch);

    const response = await GET(request("accessToken=token-123"));

    expect(response.status).toBe(500);

    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it.each([
    [400, "Invalid favorites request."],
    [401, "Please log in again."],
    [403, "Favorites access denied."],
    [404, "Recipe not found."],
    [429, "Too many requests. Please try again later."],
  ])(
    "maps an API %i to its own status and message",
    async (status, message) => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status }));

      const response = await GET(request("accessToken=token-123"));

      expect(response.status).toBe(status);
      expect(response.headers.get("Cache-Control")).toBe("private, no-store");
      expect(await response.json()).toEqual({ message });
    },
  );

  it("returns 502 when the favorites API fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 503 }),
    );

    const response = await GET(request("accessToken=token-123"));

    expect(response.status).toBe(502);

    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await response.json()).toEqual({
      message: "Could not load favorites. Please try again.",
    });
  });
});

function postRequest(body: string, cookie = "accessToken=token-123") {
  return new NextRequest("http://localhost/api/favorites", {
    method: "POST",
    headers: { cookie, "Content-Type": "application/json" },
    body,
  });
}

describe("POST /api/favorites", () => {
  it("adds the recipe to the logged-in user's favorites", async () => {
    const recipe = { id: RECIPE_ID, title: "Pancakes" };
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        data: { id: "fav-1", recipeId: RECIPE_ID, recipe },
      }),
    });
    vi.stubGlobal("fetch", mockFetch);

    const response = await POST(
      postRequest(JSON.stringify({ recipeId: RECIPE_ID })),
    );

    expect(response.status).toBe(201);

    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await response.json()).toEqual({ data: recipe });
    expect(mockFetch).toHaveBeenCalledWith(FAVORITES_API, {
      cache: "no-store",
      method: "POST",
      headers: {
        Authorization: "Bearer token-123",
        "X-Noroff-API-Key": "key-456",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ recipeId: RECIPE_ID }),
    });
  });

  it("returns 204 when the recipe is already a favorite", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 409 }),
    );

    const response = await POST(
      postRequest(JSON.stringify({ recipeId: RECIPE_ID })),
    );

    expect(response.status).toBe(204);

    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("returns 401 without calling the API when not logged in", async () => {
    const mockFetch = vi.fn();
    vi.stubGlobal("fetch", mockFetch);

    const response = await POST(
      postRequest(JSON.stringify({ recipeId: RECIPE_ID }), ""),
    );

    expect(response.status).toBe(401);

    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it.each([
    ["not JSON", "not json"],
    ["missing recipeId", JSON.stringify({})],
    ["not a UUID", JSON.stringify({ recipeId: "abc" })],
    ["null", "null"],
    ["a number recipeId", JSON.stringify({ recipeId: 1 })],
  ])("returns 400 when the body is %s", async (_case, body) => {
    const mockFetch = vi.fn();
    vi.stubGlobal("fetch", mockFetch);

    const response = await POST(postRequest(body));

    expect(response.status).toBe(400);

    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("returns 500 when the API key is not configured", async () => {
    vi.stubEnv("NOROFF_API_KEY", "");
    const mockFetch = vi.fn();
    vi.stubGlobal("fetch", mockFetch);

    const response = await POST(
      postRequest(JSON.stringify({ recipeId: RECIPE_ID })),
    );

    expect(response.status).toBe(500);

    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it.each([
    [400, "Invalid favorites request."],
    [401, "Please log in again."],
    [403, "Favorites access denied."],
    [404, "Recipe not found."],
    [429, "Too many requests. Please try again later."],
  ])(
    "maps an API %i to its own status and message",
    async (status, message) => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status }));

      const response = await POST(
        postRequest(JSON.stringify({ recipeId: RECIPE_ID })),
      );

      expect(response.status).toBe(status);
      expect(response.headers.get("Cache-Control")).toBe("private, no-store");
      expect(await response.json()).toEqual({ message });
    },
  );

  it("returns 502 when the favorites API fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 503 }),
    );

    const response = await POST(
      postRequest(JSON.stringify({ recipeId: RECIPE_ID })),
    );

    expect(response.status).toBe(502);

    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await response.json()).toEqual({
      message: "Could not save favorite. Please try again.",
    });
  });
});
