import { beforeEach, describe, expect, it, vi } from "vitest";
import { getPantryCredentials, PantryAccessError } from "@/lib/pantry-auth";
import { getPantryItems, PantryApiError } from "@/lib/pantry";
import type { PantryItem, PantryItemsResponse } from "@/types/Pantry";
import { GET } from "./route";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/pantry-auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/pantry-auth")>()),
  getPantryCredentials: vi.fn(),
}));

vi.mock("@/lib/pantry", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/pantry")>()),
  getPantryItems: vi.fn(),
}));

const mockCredentials = {
  accessToken: "mock-access-token",
  apiKey: "mock-api-key",
};

const mockItem: PantryItem = {
  id: "pantry-item-1",
  name: "Tomatoes",
  quantity: 2,
  unit: "whole",
  category: "Produce",
  owner: {
    name: "test-user",
    email: "test@example.com",
    bio: null,
    avatar: null,
    banner: null,
  },
  created: "2026-12-10T12:00:00Z",
  updated: "2026-12-10T12:00:00Z",
};

const expectedItem = {
  id: "pantry-item-1",
  name: "Tomatoes",
  quantity: 2,
  unit: "whole",
  category: "Produce",
};

function createPage(
  data: PantryItem[] = [mockItem],
  page = 1,
  nextPage: number | null = null,
): PantryItemsResponse {
  return {
    data,
    meta: {
      isFirstPage: page === 1,
      isLastPage: nextPage === null,
      currentPage: page,
      previousPage: page === 1 ? null : page - 1,
      nextPage,
      pageCount: nextPage ?? page,
      totalCount: data.length,
    },
  };
}

describe("GET /api/pantry", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    vi.mocked(getPantryCredentials).mockResolvedValue(mockCredentials);

    vi.mocked(getPantryItems).mockResolvedValue(createPage());
  });

  describe("successful requests", () => {
    it("returns only the ingredient fields required by the client", async () => {
      const response = await GET();

      expect(response.status).toBe(200);

      expect(await response.json()).toEqual({
        data: [expectedItem],
      });

      expect(getPantryCredentials).toHaveBeenCalledTimes(1);

      expect(getPantryItems).toHaveBeenCalledExactlyOnceWith(mockCredentials, {
        page: 1,
        limit: 100,
        sort: "id",
        sortOrder: "asc",
      });
    });

    it("returns an empty array when the pantry is empty", async () => {
      vi.mocked(getPantryItems).mockResolvedValue(createPage([]));

      const response = await GET();

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ data: [] });
    });

    it("prevents caching of personal pantry data", async () => {
      const response = await GET();

      expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    });

    it("retrieves all pages using consistent sorting", async () => {
      const secondItem: PantryItem = {
        ...mockItem,
        id: "pantry-item-2",
        name: "Milk",
        quantity: 1,
        unit: "litre",
        category: "Dairy",
      };

      vi.mocked(getPantryItems)
        .mockResolvedValueOnce(createPage([mockItem], 1, 2))
        .mockResolvedValueOnce(createPage([secondItem], 2));

      const response = await GET();

      expect(response.status).toBe(200);

      expect(await response.json()).toEqual({
        data: [
          expectedItem,
          {
            id: "pantry-item-2",
            name: "Milk",
            quantity: 1,
            unit: "litre",
            category: "Dairy",
          },
        ],
      });

      expect(getPantryItems).toHaveBeenCalledTimes(2);

      expect(getPantryItems).toHaveBeenNthCalledWith(2, mockCredentials, {
        page: 2,
        limit: 100,
        sort: "id",
        sortOrder: "asc",
      });
    });
  });

  describe("authentication and error handling", () => {
    it("returns 401 without fetching data when authentication is missing", async () => {
      vi.mocked(getPantryCredentials).mockRejectedValue(
        new PantryAccessError("Please log in to access your pantry.", 401),
      );

      const response = await GET();

      expect(response.status).toBe(401);

      expect(await response.json()).toEqual({
        message: "Please log in to access your pantry.",
      });

      expect(getPantryItems).not.toHaveBeenCalled();
    });

    it("returns 500 when server configuration is missing", async () => {
      vi.mocked(getPantryCredentials).mockRejectedValue(
        new PantryAccessError(
          "The pantry service is currently unavailable.",
          500,
        ),
      );

      const response = await GET();

      expect(response.status).toBe(500);

      expect(await response.json()).toEqual({
        message: "The pantry service is currently unavailable.",
      });

      expect(getPantryItems).not.toHaveBeenCalled();
    });

    it.each([
      {
        upstream: 401,
        expected: 401,
        message: "Please log in to access your pantry.",
      },
      {
        upstream: 403,
        expected: 403,
        message: "Unable to access your pantry.",
      },
      {
        upstream: 429,
        expected: 429,
        message: "Too many requests. Please try again later.",
      },
      {
        upstream: 500,
        expected: 502,
        message: "Unable to load your pantry. Please try again.",
      },
      {
        upstream: 503,
        expected: 502,
        message: "Unable to load your pantry. Please try again.",
      },
    ])(
      "maps upstream HTTP $upstream to HTTP $expected",
      async ({ upstream, expected, message }) => {
        vi.mocked(getPantryItems).mockRejectedValue(
          new PantryApiError("Internal upstream error", "http", upstream),
        );

        const response = await GET();

        expect(response.status).toBe(expected);
        expect(await response.json()).toEqual({ message });

        expect(response.headers.get("Cache-Control")).toBe("private, no-store");
      },
    );

    it("handles network failures without exposing internal details", async () => {
      vi.mocked(getPantryItems).mockRejectedValue(
        new PantryApiError("Internal network details", "network"),
      );

      const response = await GET();

      expect(response.status).toBe(502);

      expect(await response.json()).toEqual({
        message: "Unable to load your pantry. Please try again.",
      });
    });

    it("handles unexpected errors safely", async () => {
      vi.mocked(getPantryItems).mockRejectedValue(
        new Error("Sensitive internal details"),
      );

      const response = await GET();

      expect(response.status).toBe(500);

      expect(await response.json()).toEqual({
        message: "An unexpected pantry error occurred.",
      });
    });

    it("does not return partial data when a subsequent page fails", async () => {
      vi.mocked(getPantryItems)
        .mockResolvedValueOnce(createPage([mockItem], 1, 2))
        .mockRejectedValueOnce(new PantryApiError("Request failed", "network"));

      const response = await GET();

      expect(response.status).toBe(502);

      expect(await response.json()).toEqual({
        message: "Unable to load your pantry. Please try again.",
      });
    });
  });

  describe("defensive response validation", () => {
    it.each([
      { name: null },
      { quantity: "two" },
      { quantity: NaN },
      { unit: null },
      { category: undefined },
    ])("rejects malformed ingredient data: %j", async (changes) => {
      // Deliberately simulate an invalid upstream response.
      const malformedItem = {
        ...mockItem,
        ...changes,
      } as unknown as PantryItem;

      vi.mocked(getPantryItems).mockResolvedValue(createPage([malformedItem]));

      const response = await GET();

      expect(response.status).toBe(502);
    });

    it("rejects a response containing the wrong page number", async () => {
      vi.mocked(getPantryItems).mockResolvedValue(createPage([mockItem], 2));

      const response = await GET();

      expect(response.status).toBe(502);
      expect(getPantryItems).toHaveBeenCalledTimes(1);
    });

    it("rejects inconsistent pagination metadata", async () => {
      const page = createPage();

      page.meta.isLastPage = false;

      vi.mocked(getPantryItems).mockResolvedValue(page);

      const response = await GET();

      expect(response.status).toBe(502);
      expect(getPantryItems).toHaveBeenCalledTimes(1);
    });

    it("rejects repeated or backward page progression", async () => {
      vi.mocked(getPantryItems).mockResolvedValue(createPage([mockItem], 1, 1));

      const response = await GET();

      expect(response.status).toBe(502);
      expect(getPantryItems).toHaveBeenCalledTimes(1);
    });

    it("stops excessive pagination without returning partial data", async () => {
      vi.mocked(getPantryItems).mockImplementation(
        async (_credentials, options) => {
          const page = options?.page ?? 1;

          return createPage([mockItem], page, page + 1);
        },
      );

      const response = await GET();

      expect(response.status).toBe(502);
      expect(getPantryItems).toHaveBeenCalledTimes(100);

      expect(await response.json()).toEqual({
        message: "Unable to load your pantry. Please try again.",
      });
    });
  });
});
