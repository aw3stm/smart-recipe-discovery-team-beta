import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST } from "./route";
import {
  getRecipeComments,
  addRecipeComment,
  CommentApiError,
} from "@/lib/comments";

vi.mock("@/lib/comments", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/comments")>();

  return {
    ...actual,
    getRecipeComments: vi.fn(),
    addRecipeComment: vi.fn(),
  };
});

const RECIPE_ID = "00000000-0000-4000-8000-000000000001";
const URL = `http://localhost/api/recipes/${RECIPE_ID}/comments`;

const context = {
  params: Promise.resolve({ id: RECIPE_ID }),
};

const comment = {
  id: "comment-1",
  recipeId: RECIPE_ID,
  text: "Great recipe!",
  created: "2026-12-17T10:00:00.000Z",
  updated: "2026-12-17T10:00:00.000Z",
  author: {
    name: "test_user",
    avatar: null,
  },
};

function postRequest(body: unknown, authenticated = true) {
  return new NextRequest(URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(authenticated ? { Cookie: "accessToken=test-token" } : {}),
    },
    body: JSON.stringify(body),
  });
}

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

describe("Recipe comments route", () => {
  it("returns comments without authentication", async () => {
    vi.mocked(getRecipeComments).mockResolvedValue([comment]);

    const response = await GET(new NextRequest(URL), context);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: [comment] });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(getRecipeComments).toHaveBeenCalledWith(RECIPE_ID);
  });

  it("returns an empty list", async () => {
    vi.mocked(getRecipeComments).mockResolvedValue([]);

    const response = await GET(new NextRequest(URL), context);

    expect(await response.json()).toEqual({ data: [] });
  });

  it("handles upstream GET failures", async () => {
    vi.mocked(getRecipeComments).mockRejectedValue(
      new CommentApiError("Upstream error", 503),
    );

    const response = await GET(new NextRequest(URL), context);

    expect(response.status).toBe(502);
  });

  it("creates a comment using server-side credentials", async () => {
    vi.stubEnv("NOROFF_API_KEY", "test-api-key");
    vi.mocked(addRecipeComment).mockResolvedValue(comment);

    const response = await POST(
      postRequest({ text: "Great recipe!" }),
      context,
    );

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ data: comment });

    expect(addRecipeComment).toHaveBeenCalledWith(RECIPE_ID, "Great recipe!", {
      accessToken: "test-token",
      apiKey: "test-api-key",
    });
  });

  it("rejects unauthenticated submissions", async () => {
    const response = await POST(
      postRequest({ text: "Great recipe!" }, false),
      context,
    );

    expect(response.status).toBe(401);
    expect(addRecipeComment).not.toHaveBeenCalled();
  });

  it.each(["", " ", "\n\t", null, 123])(
    "rejects invalid comment text %j",
    async (text) => {
      vi.stubEnv("NOROFF_API_KEY", "test-api-key");

      const response = await POST(postRequest({ text }), context);

      expect(response.status).toBe(400);
      expect(addRecipeComment).not.toHaveBeenCalled();
    },
  );

  it("rejects malformed JSON", async () => {
    vi.stubEnv("NOROFF_API_KEY", "test-api-key");

    const request = new NextRequest(URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: "accessToken=test-token",
      },
      body: "{invalid",
    });

    const response = await POST(request, context);

    expect(response.status).toBe(400);
    expect(addRecipeComment).not.toHaveBeenCalled();
  });

  it("handles missing API configuration", async () => {
    vi.stubEnv("NOROFF_API_KEY", "");

    const response = await POST(
      postRequest({ text: "Great recipe!" }),
      context,
    );

    expect(response.status).toBe(500);
    expect(addRecipeComment).not.toHaveBeenCalled();
  });

  it.each([401, 403])(
    "preserves upstream authentication status %i",
    async (status) => {
      vi.stubEnv("NOROFF_API_KEY", "test-api-key");

      vi.mocked(addRecipeComment).mockRejectedValue(
        new CommentApiError("Authentication failed", status),
      );

      const response = await POST(
        postRequest({ text: "Great recipe!" }),
        context,
      );

      expect(response.status).toBe(status);
    },
  );

  it("handles network failures without exposing error details", async () => {
    vi.stubEnv("NOROFF_API_KEY", "test-api-key");

    vi.mocked(addRecipeComment).mockRejectedValue(
      new Error("Internal connection details"),
    );

    const response = await POST(
      postRequest({ text: "Great recipe!" }),
      context,
    );

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
      message: "Unable to load or submit comments. Please try again.",
    });
  });
  it("rejects oversized comments before calling the API service", async () => {
    vi.stubEnv("NOROFF_API_KEY", "test-api-key");

    const response = await POST(
      postRequest({ text: "a".repeat(281) }),
      context,
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      message: "Comment cannot exceed 280 characters.",
    });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(addRecipeComment).not.toHaveBeenCalled();
  });

  it("accepts exactly 280 characters after trimming", async () => {
    vi.stubEnv("NOROFF_API_KEY", "test-api-key");

    const text = "a".repeat(280);
    const expectedComment = { ...comment, text };

    vi.mocked(addRecipeComment).mockResolvedValue(expectedComment);

    const response = await POST(postRequest({ text: `  ${text}  ` }), context);

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      data: expectedComment,
    });

    expect(addRecipeComment).toHaveBeenCalledExactlyOnceWith(RECIPE_ID, text, {
      accessToken: "test-token",
      apiKey: "test-api-key",
    });
  });
});
