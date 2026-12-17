import { afterEach, describe, expect, it, vi } from "vitest";
import { getRecipeComments, addRecipeComment } from "./comments";

const RECIPE_ID = "00000000-0000-4000-8000-000000000001";

const URL = `https://v2.api.noroff.dev/recipe-book/recipes/${RECIPE_ID}/comments`;

const credentials = {
  accessToken: "test-token",
  apiKey: "test-api-key",
};

const comment = {
  id: "comment-1",
  recipeId: RECIPE_ID,
  text: "This was delicious!",
  created: "2026-12-16T10:00:00.000Z",
  updated: "2026-12-16T10:00:00.000Z",
  author: {
    name: "test_user",
    avatar: null,
  },
};

function mockResponse(data: unknown, status = 200) {
  const mockFetch = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => ({ data }),
  });

  vi.stubGlobal("fetch", mockFetch);

  return mockFetch;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Recipe comments API service", () => {
  it.each([
    { ...comment, recipeId: "another-recipe" },
    { ...comment, created: "invalid" },
    { ...comment, author: { name: "test", avatar: { url: null } } },
  ])(
    "preserves 502 errors for invalid comment structures %j",
    async (invalid) => {
      mockResponse([invalid]);
      await expect(getRecipeComments(RECIPE_ID)).rejects.toMatchObject({
        name: "CommentApiError",
        status: 502,
        message: "Invalid comments API response.",
      });
      mockResponse(invalid, 201);
      await expect(
        addRecipeComment(RECIPE_ID, comment.text, credentials),
      ).rejects.toMatchObject({
        name: "CommentApiError",
        status: 502,
        message: "Invalid comments API response.",
      });
    },
  );

  it("sanitises successful POST responses including avatar fields", async () => {
    mockResponse(
      {
        ...comment,
        extra: "omit",
        author: {
          ...comment.author,
          email: "private@example.com",
          avatar: {
            url: "https://example.com/avatar.png",
            alt: "Avatar",
            extra: "omit",
          },
        },
      },
      201,
    );
    await expect(
      addRecipeComment(RECIPE_ID, comment.text, credentials),
    ).resolves.toEqual({
      ...comment,
      author: {
        name: comment.author.name,
        avatar: { url: "https://example.com/avatar.png", alt: "Avatar" },
      },
    });
  });

  it("fetches comments without authentication", async () => {
    const mockFetch = mockResponse([comment]);

    await expect(getRecipeComments(RECIPE_ID)).resolves.toEqual([comment]);

    expect(mockFetch).toHaveBeenCalledWith(URL, {
      cache: "no-store",
    });
  });

  it("returns an empty array when no comments exist", async () => {
    mockResponse([]);

    await expect(getRecipeComments(RECIPE_ID)).resolves.toEqual([]);
  });

  it("returns newest comments first", async () => {
    const newer = {
      ...comment,
      id: "comment-2",
      created: "2026-12-17T10:00:00.000Z",
    };

    mockResponse([comment, newer]);

    await expect(getRecipeComments(RECIPE_ID)).resolves.toEqual([
      newer,
      comment,
    ]);
  });

  it("posts a comment with authenticated headers", async () => {
    const mockFetch = mockResponse(comment, 201);

    await expect(
      addRecipeComment(RECIPE_ID, comment.text, credentials),
    ).resolves.toEqual(comment);

    expect(mockFetch).toHaveBeenCalledWith(URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer test-token",
        "X-Noroff-API-Key": "test-api-key",
      },
      body: JSON.stringify({ text: comment.text }),
      cache: "no-store",
    });
  });

  it.each(["", " ", "\n\t"])(
    "rejects empty comment %j without fetching",
    async (text) => {
      const mockFetch = vi.fn();

      vi.stubGlobal("fetch", mockFetch);

      await expect(
        addRecipeComment(RECIPE_ID, text, credentials),
      ).rejects.toThrow();

      expect(mockFetch).not.toHaveBeenCalled();
    },
  );

  it.each(["", "invalid-id", "../recipes"])(
    "rejects invalid recipe ID %j without fetching",
    async (id) => {
      const mockFetch = vi.fn();

      vi.stubGlobal("fetch", mockFetch);

      await expect(getRecipeComments(id)).rejects.toThrow();

      expect(mockFetch).not.toHaveBeenCalled();
    },
  );

  it.each([404, 429, 500, 503])(
    "rejects failed GET requests with HTTP %i",
    async (status) => {
      mockResponse(null, status);

      await expect(getRecipeComments(RECIPE_ID)).rejects.toThrow();
    },
  );

  it.each([400, 401, 403, 500])(
    "rejects failed POST requests with HTTP %i",
    async (status) => {
      mockResponse(null, status);

      await expect(
        addRecipeComment(RECIPE_ID, comment.text, credentials),
      ).rejects.toThrow();
    },
  );

  it("rejects a malformed list response", async () => {
    mockResponse(null);

    await expect(getRecipeComments(RECIPE_ID)).rejects.toThrow();
  });

  it("rejects malformed comment items", async () => {
    mockResponse([{ id: "invalid" }]);

    await expect(getRecipeComments(RECIPE_ID)).rejects.toThrow();
  });

  it("rejects a malformed POST response", async () => {
    mockResponse(null, 201);

    await expect(
      addRecipeComment(RECIPE_ID, comment.text, credentials),
    ).rejects.toThrow();
  });

  it("rejects comments exceeding 280 characters without fetching", async () => {
    const mockFetch = vi.fn();

    vi.stubGlobal("fetch", mockFetch);

    await expect(
      addRecipeComment(RECIPE_ID, "a".repeat(281), credentials),
    ).rejects.toMatchObject({
      name: "CommentApiError",
      status: 400,
      message: "Comment cannot exceed 280 characters.",
    });

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("accepts exactly 280 characters after trimming", async () => {
    const text = "a".repeat(280);
    const expectedComment = { ...comment, text };
    const mockFetch = mockResponse(expectedComment, 201);

    await expect(
      addRecipeComment(RECIPE_ID, `  ${text}  `, credentials),
    ).resolves.toEqual(expectedComment);

    expect(mockFetch).toHaveBeenCalledExactlyOnceWith(
      URL,
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ text }),
      }),
    );
  });

  it("does not expose unnecessary author information", async () => {
    mockResponse([
      {
        ...comment,
        author: {
          ...comment.author,
          email: "test@stud.noroff.no",
          bio: null,
          banner: null,
        },
      },
    ]);

    await expect(getRecipeComments(RECIPE_ID)).resolves.toEqual([comment]);
  });
});
