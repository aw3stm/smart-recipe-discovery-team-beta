import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));
import { NextRequest } from "next/server";
import { DELETE } from "./route";

const FAVORITES_API = "https://v2.api.noroff.dev/recipe-book/favorites";
const RECIPE_ID = "00000000-0000-4000-8000-000000000001";

function remove(recipeId: string, cookie = "accessToken=token-123") {
  const request = new NextRequest(
    `http://localhost/api/favorites/${recipeId}`,
    { method: "DELETE", headers: cookie ? { cookie } : {} },
  );

  return DELETE(request, { params: Promise.resolve({ recipeId }) });
}

beforeEach(() => {
  vi.stubEnv("NOROFF_API_KEY", "key-456");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("DELETE /api/favorites/[recipeId]", () => {
  it("removes the recipe from the logged-in user's favorites", async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, status: 204 });
    vi.stubGlobal("fetch", mockFetch);

    const response = await remove(RECIPE_ID);

    expect(response.status).toBe(204);

    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(mockFetch).toHaveBeenCalledWith(`${FAVORITES_API}/${RECIPE_ID}`, {
      cache: "no-store",
      method: "DELETE",
      headers: {
        Authorization: "Bearer token-123",
        "X-Noroff-API-Key": "key-456",
      },
    });
  });

  it("returns 401 without calling the API when not logged in", async () => {
    const mockFetch = vi.fn();
    vi.stubGlobal("fetch", mockFetch);

    const response = await remove(RECIPE_ID, "");

    expect(response.status).toBe(401);

    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("returns 400 without calling the API for a non-UUID recipe ID", async () => {
    const mockFetch = vi.fn();
    vi.stubGlobal("fetch", mockFetch);

    const response = await remove("abc");

    expect(response.status).toBe(400);

    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("returns 204 when the recipe was not a favorite", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 404 }),
    );

    const response = await remove(RECIPE_ID);

    expect(response.status).toBe(204);

    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it.each([
    [400, "Invalid favorites request."],
    [401, "Please log in again."],
    [403, "Favorites access denied."],
    [429, "Too many requests. Please try again later."],
  ])(
    "maps an API %i to its own status and message",
    async (status, message) => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status }));

      const response = await remove(RECIPE_ID);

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

    const response = await remove(RECIPE_ID);

    expect(response.status).toBe(502);

    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await response.json()).toEqual({
      message: "Could not remove favorite. Please try again.",
    });
  });
});
