// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import type { RecipeComment } from "@/types/RecipeComment";
import RecipeComments from "./RecipeComments";

const { mockUseAuth } = vi.hoisted(() => ({
  mockUseAuth: vi.fn(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: mockUseAuth,
}));

const RECIPE_ID = "00000000-0000-4000-8000-000000000001";

const URL = `/api/recipes/${RECIPE_ID}/comments`;

const comment: RecipeComment = {
  id: "comment-1",
  recipeId: RECIPE_ID,
  text: "Delicious recipe!",
  created: "2026-12-16T10:00:00.000Z",
  updated: "2026-12-16T10:00:00.000Z",
  author: {
    name: "test_user",
    avatar: null,
  },
};

const newComment: RecipeComment = {
  ...comment,
  id: "comment-2",
  text: "I added extra garlic!",
  created: "2026-12-17T10:00:00.000Z",
};

function response(data: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => ({ data }),
  };
}

function logIn() {
  mockUseAuth.mockReturnValue({
    user: { name: "test_user" },
  });
}

function submitComment(text: string) {
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: text },
  });

  fireEvent.click(screen.getByRole("button", { name: "Add comment" }));
}

beforeEach(() => {
  mockUseAuth.mockReturnValue({ user: null });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe("RecipeComments", () => {
  it("shows a loading state while fetching comments", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );

    render(<RecipeComments recipeId={RECIPE_ID} />);

    expect(screen.getByText("Loading comments...")).toBeTruthy();
  });

  it("displays the current comment count", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response([comment])));

    render(<RecipeComments recipeId={RECIPE_ID} />);

    expect(
      await screen.findByRole("heading", {
        name: "Comments (1)",
        level: 2,
      }),
    ).toBeInTheDocument();
  });

  it("fetches and displays existing comments", async () => {
    const mockFetch = vi.fn().mockResolvedValue(response([comment]));

    vi.stubGlobal("fetch", mockFetch);

    render(<RecipeComments recipeId={RECIPE_ID} />);

    expect(await screen.findByText(comment.text)).toBeTruthy();

    expect(mockFetch).toHaveBeenCalledWith(
      URL,
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("shows the empty state when no comments exist", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response([])));

    render(<RecipeComments recipeId={RECIPE_ID} />);

    expect(
      await screen.findByText("No comments yet. Be the first to share a tip!"),
    ).toBeTruthy();
  });

  it("shows an error when fetching comments fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response(null, 502)));

    render(<RecipeComments recipeId={RECIPE_ID} />);

    expect(await screen.findByRole("alert")).toHaveProperty(
      "textContent",
      "Unable to load comments. Refresh the page to try again.",
    );
  });

  it("shows a login link instead of the form when logged out", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response([])));

    render(<RecipeComments recipeId={RECIPE_ID} />);

    expect(
      screen
        .getByRole("link", { name: "Log in to leave a comment" })
        .getAttribute("href"),
    ).toBe("/login");

    expect(screen.queryByRole("textbox")).toBeNull();

    await screen.findByText("No comments yet. Be the first to share a tip!");
  });

  it("displays the comment form when logged in", async () => {
    logIn();

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response([])));

    render(<RecipeComments recipeId={RECIPE_ID} />);

    expect(screen.getByRole("textbox", { name: "Your comment" })).toBeTruthy();

    expect(
      screen.queryByRole("link", {
        name: "Log in to leave a comment",
      }),
    ).toBeNull();

    await screen.findByText("No comments yet. Be the first to share a tip!");
  });

  it("posts and displays a new comment without reloading", async () => {
    logIn();

    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(response([comment]))
      .mockResolvedValueOnce(response(newComment, 201));

    vi.stubGlobal("fetch", mockFetch);

    render(<RecipeComments recipeId={RECIPE_ID} />);

    await screen.findByText(comment.text);

    submitComment(newComment.text);

    expect(await screen.findByText(newComment.text)).toBeTruthy();

    expect(mockFetch).toHaveBeenLastCalledWith(URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text: newComment.text }),
    });

    expect(mockFetch).toHaveBeenCalledTimes(2);

    const items = screen.getAllByRole("listitem");

    expect(items[0].textContent).toContain(newComment.text);
    expect(items[1].textContent).toContain(comment.text);
  });

  it("preserves existing comments when the session expires", async () => {
    logIn();

    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(response([comment]))
        .mockResolvedValueOnce(response(null, 401)),
    );

    render(<RecipeComments recipeId={RECIPE_ID} />);

    await screen.findByText(comment.text);

    submitComment(newComment.text);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Your session has expired. Please log in again.",
    );

    expect(screen.getByRole("link", { name: "Log in again" })).toHaveAttribute(
      "href",
      "/login",
    );

    expect(screen.getByRole("textbox", { name: "Your comment" })).toHaveValue(
      newComment.text,
    );

    const list = within(screen.getByRole("list"));

    expect(list.getByText(comment.text)).toBeTruthy();
    expect(list.queryByText(newComment.text)).toBeNull();
    expect(list.getAllByRole("listitem")).toHaveLength(1);

    expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe(
      newComment.text,
    );
  });

  it.each([403, 502])(
    "preserves comments and the draft when submission fails with HTTP %i",
    async (status) => {
      logIn();

      vi.stubGlobal(
        "fetch",
        vi
          .fn()
          .mockResolvedValueOnce(response([comment]))
          .mockResolvedValueOnce(response(null, status)),
      );

      render(<RecipeComments recipeId={RECIPE_ID} />);

      await screen.findByText(comment.text);

      submitComment(newComment.text);

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Unable to add comment. Please try again.",
      );

      expect(
        screen.queryByRole("link", { name: "Log in again" }),
      ).not.toBeInTheDocument();

      expect(screen.getByRole("textbox", { name: "Your comment" })).toHaveValue(
        newComment.text,
      );

      const list = within(screen.getByRole("list"));

      expect(list.getByText(comment.text)).toBeInTheDocument();
      expect(list.queryByText(newComment.text)).not.toBeInTheDocument();
      expect(list.getAllByRole("listitem")).toHaveLength(1);
    },
  );

  it("does not lose or duplicate a new comment when GET finishes after POST", async () => {
    logIn();

    let finishLoading: (value: unknown) => void = () => {};

    const mockFetch = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finishLoading = resolve;
          }),
      )
      .mockResolvedValueOnce(response(newComment, 201));

    vi.stubGlobal("fetch", mockFetch);

    render(<RecipeComments recipeId={RECIPE_ID} />);

    submitComment(newComment.text);

    await screen.findByText(newComment.text);

    await act(async () => {
      finishLoading(response([comment, newComment]));
    });

    expect(await screen.findByText(comment.text)).toBeTruthy();
    expect(screen.getAllByText(newComment.text)).toHaveLength(1);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });
});
