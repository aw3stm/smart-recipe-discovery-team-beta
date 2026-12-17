import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { PUT, DELETE } from "./route";
import {
  updateRecipeComment,
  deleteRecipeComment,
  CommentApiError,
} from "@/lib/comments";

vi.mock("@/lib/comments", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/comments")>();

  return {
    ...actual,
    updateRecipeComment: vi.fn(),
    deleteRecipeComment: vi.fn(),
  };
});

const RECIPE_ID = "00000000-0000-4000-8000-000000000001";
const COMMENT_ID = "00000000-0000-4000-8000-000000000002";
const URL = `http://localhost/api/recipes/${RECIPE_ID}/comments/${COMMENT_ID}`;

const context = {
  params: Promise.resolve({ id: RECIPE_ID, commentId: COMMENT_ID }),
};

const credentials = {
  accessToken: "test-token",
  apiKey: "test-api-key",
};

const comment = {
  id: COMMENT_ID,
  recipeId: RECIPE_ID,
  text: "Even better with lemon",
  created: "2026-12-17T10:00:00.000Z",
  updated: "2026-12-17T11:00:00.000Z",
  author: {
    name: "test_user",
    avatar: null,
  },
};

function request(method: string, body?: unknown, authenticated = true) {
  return new NextRequest(URL, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(authenticated ? { Cookie: "accessToken=test-token" } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

describe("Single recipe comment route", () => {
  it("updates a comment using server-side credentials", async () => {
    vi.stubEnv("NOROFF_API_KEY", "test-api-key");
    vi.mocked(updateRecipeComment).mockResolvedValue(comment);

    const response = await PUT(
      request("PUT", { text: "  Even better with lemon  " }),
      context,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: comment });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(updateRecipeComment).toHaveBeenCalledWith(
      RECIPE_ID,
      COMMENT_ID,
      "Even better with lemon",
      credentials,
    );
  });

  it("rejects an updated comment with another ID", async () => {
    vi.stubEnv("NOROFF_API_KEY", "test-api-key");
    vi.mocked(updateRecipeComment).mockResolvedValue({
      ...comment,
      id: "00000000-0000-4000-8000-000000000003",
    });

    const response = await PUT(
      request("PUT", { text: "Even better" }),
      context,
    );

    expect(response.status).toBe(502);
  });

  it("deletes a comment using server-side credentials", async () => {
    vi.stubEnv("NOROFF_API_KEY", "test-api-key");
    vi.mocked(deleteRecipeComment).mockResolvedValue();

    const response = await DELETE(request("DELETE"), context);

    expect(response.status).toBe(204);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(deleteRecipeComment).toHaveBeenCalledWith(COMMENT_ID, credentials);
  });

  it("rejects unauthenticated edits and deletes", async () => {
    vi.stubEnv("NOROFF_API_KEY", "test-api-key");

    const putResponse = await PUT(
      request("PUT", { text: "Even better" }, false),
      context,
    );
    const deleteResponse = await DELETE(
      request("DELETE", undefined, false),
      context,
    );

    expect(putResponse.status).toBe(401);
    expect(deleteResponse.status).toBe(401);
    expect(updateRecipeComment).not.toHaveBeenCalled();
    expect(deleteRecipeComment).not.toHaveBeenCalled();
  });

  it.each(["", " ", null, 123, "a".repeat(281)])(
    "rejects invalid edited text %j",
    async (text) => {
      vi.stubEnv("NOROFF_API_KEY", "test-api-key");

      const response = await PUT(request("PUT", { text }), context);

      expect(response.status).toBe(400);
      expect(updateRecipeComment).not.toHaveBeenCalled();
    },
  );

  it("handles missing API configuration", async () => {
    vi.stubEnv("NOROFF_API_KEY", "");

    const putResponse = await PUT(
      request("PUT", { text: "Even better" }),
      context,
    );
    const deleteResponse = await DELETE(request("DELETE"), context);

    expect(putResponse.status).toBe(500);
    expect(deleteResponse.status).toBe(500);
  });

  it.each([
    [401, "Please log in again."],
    [403, "Comment access denied."],
    [404, "Comment not found."],
  ])("maps upstream status %i to %j", async (status, message) => {
    vi.stubEnv("NOROFF_API_KEY", "test-api-key");

    vi.mocked(updateRecipeComment).mockRejectedValue(
      new CommentApiError("Upstream error", status),
    );
    vi.mocked(deleteRecipeComment).mockRejectedValue(
      new CommentApiError("Upstream error", status),
    );

    const putResponse = await PUT(
      request("PUT", { text: "Even better" }),
      context,
    );
    const deleteResponse = await DELETE(request("DELETE"), context);

    expect(putResponse.status).toBe(status);
    expect(await putResponse.json()).toEqual({ message });
    expect(deleteResponse.status).toBe(status);
    expect(await deleteResponse.json()).toEqual({ message });
  });

  it("handles network failures without exposing error details", async () => {
    vi.stubEnv("NOROFF_API_KEY", "test-api-key");

    vi.mocked(deleteRecipeComment).mockRejectedValue(
      new Error("Internal connection details"),
    );

    const response = await DELETE(request("DELETE"), context);

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
      message: "Unable to save your comment. Please try again.",
    });
  });
});
