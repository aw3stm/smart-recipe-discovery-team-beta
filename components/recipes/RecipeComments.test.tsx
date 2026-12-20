// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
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

const invalidComments: unknown[] = [
  null,
  ...Object.keys(comment).map((field) =>
    Object.fromEntries(
      Object.entries(comment).filter(([key]) => key !== field),
    ),
  ),
  { ...comment, id: " " },
  { ...comment, text: 42 },
  { ...comment, created: "invalid" },
  { ...comment, updated: null },
  { ...comment, author: null },
  { ...comment, author: { name: 42 } },
  { ...comment, author: { name: "test", avatar: { url: 42 } } },
  {
    ...comment,
    author: {
      name: "test",
      avatar: { url: "https://example.com/a.png", alt: null },
    },
  },
  { ...comment, recipeId: "00000000-0000-4000-8000-000000000002" },
];

const invalidEnvelopes: unknown[] = [
  null,
  [],
  "invalid",
  {},
  { comments: [] },
  { data: null },
];

function jsonResponse(payload: unknown) {
  return { ok: true, status: 200, json: async () => payload };
}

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
  it.each([
    { name: "test_user" },
    { name: "test_user", avatar: null },
    { name: "test_user", avatar: { url: "https://example.com/avatar.png" } },
    {
      name: "test_user",
      avatar: { url: "https://example.com/avatar.png", alt: "Avatar" },
    },
  ])("accepts valid GET and POST comments with author %j", async (author) => {
    logIn();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(response([{ ...comment, author }]))
        .mockResolvedValueOnce(response({ ...newComment, author }, 201)),
    );
    render(<RecipeComments recipeId={RECIPE_ID} />);
    await screen.findByText(comment.text);
    submitComment(newComment.text);

    expect(
      await screen.findByText("Comment added successfully."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Comments (2)" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveValue("");
    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent(
      newComment.text,
    );
  });

  it.each([
    ...invalidEnvelopes,
    { data: comment },
    ...invalidComments.map((value) => ({ data: [comment, value] })),
  ])(
    "rejects malformed GET data without displaying a partial list: %j",
    async (payload) => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(payload)));
      render(<RecipeComments recipeId={RECIPE_ID} />);

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Unable to load comments.",
      );
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: "Comments" }),
      ).toBeInTheDocument();
    },
  );

  it.each([
    ...invalidEnvelopes,
    { data: [newComment] },
    ...invalidComments.map((value) => ({ data: value })),
  ])(
    "preserves the list, count and draft for malformed POST data: %j",
    async (payload) => {
      logIn();
      vi.stubGlobal(
        "fetch",
        vi
          .fn()
          .mockResolvedValueOnce(response([comment]))
          .mockResolvedValueOnce(jsonResponse(payload)),
      );
      render(<RecipeComments recipeId={RECIPE_ID} />);
      await screen.findByText(comment.text);
      submitComment(newComment.text);

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Unable to add comment. Please try again.",
      );
      expect(
        screen.getByRole("heading", { name: "Comments (1)" }),
      ).toBeInTheDocument();
      expect(screen.getAllByRole("listitem")).toHaveLength(1);
      expect(
        within(screen.getByRole("list")).getByText(comment.text),
      ).toBeInTheDocument();
      expect(screen.getByRole("textbox")).toHaveValue(newComment.text);
      expect(screen.getByRole("button", { name: "Add comment" })).toBeEnabled();
      expect(
        screen.queryByText("Comment added successfully."),
      ).not.toBeInTheDocument();
    },
  );

  it("preserves a posted comment and its count when a late GET contains an invalid item", async () => {
    logIn();
    let finishLoading!: (value: unknown) => void;
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              finishLoading = resolve;
            }),
        )
        .mockResolvedValueOnce(response(newComment, 201)),
    );
    render(<RecipeComments recipeId={RECIPE_ID} />);
    submitComment(newComment.text);
    await screen.findByText(newComment.text);

    await act(async () => {
      finishLoading(response([comment, null]));
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to load comments.",
    );
    expect(
      screen.getByRole("heading", { name: "Comments (1)" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByText(newComment.text)).toBeInTheDocument();
    expect(screen.queryByText(comment.text)).not.toBeInTheDocument();
  });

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

  describe("own comments", () => {
    const COMMENT_ID = "00000000-0000-4000-8000-000000000002";
    const ownComment: RecipeComment = { ...comment, id: COMMENT_ID };
    const otherComment: RecipeComment = {
      ...newComment,
      author: { name: "other_user", avatar: null },
    };

    it("shows edit and delete only on the logged-in user's comments", async () => {
      logIn();

      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(response([ownComment, otherComment])),
      );

      render(<RecipeComments recipeId={RECIPE_ID} />);

      await screen.findByText(otherComment.text);

      expect(
        screen.getAllByRole("button", { name: /^Edit your comment/ }),
      ).toHaveLength(1);
      expect(
        screen.getAllByRole("button", { name: /^Delete your comment/ }),
      ).toHaveLength(1);
    });

    it("shows no edit or delete buttons when logged out", async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response([ownComment])));

      render(<RecipeComments recipeId={RECIPE_ID} />);

      await screen.findByText(ownComment.text);

      expect(screen.queryByRole("button", { name: /your comment/ })).toBeNull();
    });

    it("saves an edit and updates the list without reloading", async () => {
      logIn();

      const updated = { ...ownComment, text: "Even better with lemon" };
      const mockFetch = vi
        .fn()
        .mockResolvedValueOnce(response([ownComment]))
        .mockResolvedValueOnce(response(updated));

      vi.stubGlobal("fetch", mockFetch);

      render(<RecipeComments recipeId={RECIPE_ID} />);

      fireEvent.click(
        await screen.findByRole("button", { name: /^Edit your comment/ }),
      );
      fireEvent.change(
        screen.getByRole("textbox", { name: "Edit your comment" }),
        { target: { value: updated.text } },
      );
      fireEvent.click(screen.getByRole("button", { name: "Save comment" }));

      await waitFor(() => {
        expect(
          screen.queryByRole("textbox", { name: "Edit your comment" }),
        ).toBeNull();
      });

      const list = within(screen.getByRole("list"));

      expect(list.getByText(updated.text)).toBeInTheDocument();
      expect(list.queryByText(ownComment.text)).toBeNull();
      expect(mockFetch).toHaveBeenLastCalledWith(`${URL}/${COMMENT_ID}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: updated.text }),
      });
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it("deletes after confirmation and updates the list and count", async () => {
      logIn();

      const mockFetch = vi
        .fn()
        .mockResolvedValueOnce(response([ownComment, otherComment]))
        .mockResolvedValueOnce({ ok: true, status: 204 });

      vi.stubGlobal("fetch", mockFetch);

      render(<RecipeComments recipeId={RECIPE_ID} />);

      fireEvent.click(
        await screen.findByRole("button", { name: /^Delete your comment/ }),
      );
      fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));

      expect(
        await screen.findByRole("heading", { name: "Comments (1)" }),
      ).toBeInTheDocument();
      expect(screen.queryByText(ownComment.text)).toBeNull();
      expect(screen.getByText(otherComment.text)).toBeInTheDocument();
      expect(mockFetch).toHaveBeenLastCalledWith(`${URL}/${COMMENT_ID}`, {
        method: "DELETE",
      });
    });

    it("keeps the comment when the session expires while deleting", async () => {
      logIn();

      vi.stubGlobal(
        "fetch",
        vi
          .fn()
          .mockResolvedValueOnce(response([ownComment]))
          .mockResolvedValueOnce(response(null, 401)),
      );

      render(<RecipeComments recipeId={RECIPE_ID} />);

      fireEvent.click(
        await screen.findByRole("button", { name: /^Delete your comment/ }),
      );
      fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Your session has expired. Please log in again.",
      );
      expect(screen.getByText(ownComment.text)).toBeInTheDocument();
    });

    it("keeps the old text when an edit returns an invalid response", async () => {
      logIn();

      vi.stubGlobal(
        "fetch",
        vi
          .fn()
          .mockResolvedValueOnce(response([ownComment]))
          .mockResolvedValueOnce(response({ id: "invalid" })),
      );

      render(<RecipeComments recipeId={RECIPE_ID} />);

      fireEvent.click(
        await screen.findByRole("button", { name: /^Edit your comment/ }),
      );
      fireEvent.change(
        screen.getByRole("textbox", { name: "Edit your comment" }),
        { target: { value: "Even better with lemon" } },
      );
      fireEvent.click(screen.getByRole("button", { name: "Save comment" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Unable to save comment. Please try again.",
      );
    });
  });
});
