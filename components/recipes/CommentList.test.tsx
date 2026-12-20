// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { RecipeComment } from "@/types/RecipeComment";
import CommentList from "./CommentList";

const comment: RecipeComment = {
  id: "comment-1",
  recipeId: "00000000-0000-4000-8000-000000000001",
  text: "This was delicious!",
  created: "2026-12-17T10:00:00.000Z",
  updated: "2026-12-17T10:00:00.000Z",
  author: {
    name: "test_user",
    avatar: {
      url: "https://example.com/avatar.png",
      alt: "User avatar",
    },
  },
};

describe("CommentList", () => {
  it("renders the author, date and comment text", () => {
    render(<CommentList comments={[comment]} />);

    expect(screen.getByText("test_user")).toBeTruthy();
    expect(screen.getByText("17 Dec 2026")).toBeTruthy();
    expect(screen.getByText("This was delicious!")).toBeTruthy();
  });

  it("renders an avatar when available", () => {
    const { container } = render(<CommentList comments={[comment]} />);

    expect(container.querySelector("img")?.getAttribute("src")).toBe(
      comment.author.avatar?.url,
    );
  });

  it("renders comments without an avatar", () => {
    const { container } = render(
      <CommentList
        comments={[
          {
            ...comment,
            author: {
              name: "test_user",
              avatar: null,
            },
          },
        ]}
      />,
    );

    expect(screen.getByText("test_user")).toBeTruthy();
    expect(container.querySelector("img")).toBeNull();
  });

  it("renders the required empty state", () => {
    render(<CommentList comments={[]} />);

    expect(
      screen.getByText("No comments yet. Be the first to share a tip!"),
    ).toBeTruthy();
  });

  it("renders comment content as plain text", () => {
    const text = "<strong>Great recipe!</strong>";

    const { container } = render(
      <CommentList comments={[{ ...comment, text }]} />,
    );

    expect(screen.getByText(text)).toBeTruthy();
    expect(container.querySelector("strong")).toBeNull();
  });

  it("renders comments as a semantic list", () => {
    render(
      <CommentList comments={[comment, { ...comment, id: "comment-2" }]} />,
    );

    expect(screen.getByRole("list")).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  describe("own comment actions", () => {
    const otherComment: RecipeComment = {
      ...comment,
      id: "comment-2",
      author: { name: "other_user", avatar: null },
    };

    function renderOwn(
      onUpdate = vi.fn().mockResolvedValue(undefined),
      onDelete = vi.fn().mockResolvedValue(undefined),
    ) {
      render(
        <CommentList
          comments={[comment, otherComment]}
          currentUserName="test_user"
          onUpdate={onUpdate}
          onDelete={onDelete}
        />,
      );

      return { onUpdate, onDelete };
    }

    it("shows labelled edit and delete buttons only on the user's own comments", () => {
      renderOwn();

      expect(
        screen.getAllByRole("button", { name: /^Edit your comment/ }),
      ).toHaveLength(1);
      expect(
        screen.getAllByRole("button", { name: /^Delete your comment/ }),
      ).toHaveLength(1);
      expect(
        screen.getByRole("button", {
          name: "Edit your comment: This was delicious!",
        }),
      ).toBeInTheDocument();
    });

    it("shows no actions when logged out", () => {
      render(
        <CommentList
          comments={[comment, otherComment]}
          onUpdate={vi.fn()}
          onDelete={vi.fn()}
        />,
      );

      expect(screen.queryByRole("button")).toBeNull();
    });

    it("asks for confirmation before deleting", async () => {
      const { onDelete } = renderOwn();

      fireEvent.click(
        screen.getByRole("button", { name: /^Delete your comment/ }),
      );

      expect(onDelete).not.toHaveBeenCalled();
      expect(
        screen.getByRole("group", { name: "Delete comment confirmation" }),
      ).toHaveTextContent("Delete this comment?");
      expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();

      fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));

      await waitFor(() => {
        expect(onDelete).toHaveBeenCalledWith("comment-1");
      });
    });

    it("cancels a delete and returns focus to the delete button", () => {
      const { onDelete } = renderOwn();

      fireEvent.click(
        screen.getByRole("button", { name: /^Delete your comment/ }),
      );
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

      expect(onDelete).not.toHaveBeenCalled();
      expect(
        screen.getByRole("button", { name: /^Delete your comment/ }),
      ).toHaveFocus();
    });

    it("keeps the confirmation and shows an error when deleting fails", async () => {
      renderOwn(undefined, vi.fn().mockRejectedValue(new Error("Failed")));

      fireEvent.click(
        screen.getByRole("button", { name: /^Delete your comment/ }),
      );
      fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Unable to delete comment. Please try again.",
      );
      expect(
        screen.getByRole("button", { name: "Confirm delete" }),
      ).toBeInTheDocument();
    });

    it("asks to log in again when the session expires while deleting", async () => {
      renderOwn(
        undefined,
        vi.fn().mockRejectedValue(new Error("COMMENT_SESSION_EXPIRED")),
      );

      fireEvent.click(
        screen.getByRole("button", { name: /^Delete your comment/ }),
      );
      fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Your session has expired. Please log in again.",
      );
      expect(
        screen.getByRole("link", { name: "Log in again" }),
      ).toHaveAttribute("href", "/login");
    });

    it("edits a comment in place and focuses the text", async () => {
      const { onUpdate } = renderOwn();

      fireEvent.click(
        screen.getByRole("button", { name: /^Edit your comment/ }),
      );

      const textarea = screen.getByRole("textbox", {
        name: "Edit your comment",
      });

      expect(textarea).toHaveValue(comment.text);
      expect(textarea).toHaveFocus();

      fireEvent.change(textarea, { target: { value: "Even better" } });
      fireEvent.click(screen.getByRole("button", { name: "Save comment" }));

      await waitFor(() => {
        expect(onUpdate).toHaveBeenCalledWith("comment-1", "Even better");
      });
      await waitFor(() => {
        expect(screen.queryByRole("textbox")).toBeNull();
      });
    });

    it("shortens long comments in the button labels", () => {
      render(
        <CommentList
          comments={[{ ...comment, text: "a".repeat(60) }]}
          currentUserName="test_user"
          onUpdate={vi.fn()}
          onDelete={vi.fn()}
        />,
      );

      expect(
        screen.getByRole("button", {
          name: `Delete your comment: ${"a".repeat(40)}...`,
        }),
      ).toBeInTheDocument();
    });

    it("announces when a comment is updated or deleted", async () => {
      renderOwn();

      fireEvent.click(
        screen.getByRole("button", { name: /^Edit your comment/ }),
      );
      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "Even better" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Save comment" }));

      expect(await screen.findByRole("status")).toHaveTextContent(
        "Comment updated.",
      );

      fireEvent.click(
        screen.getByRole("button", { name: /^Delete your comment/ }),
      );
      fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));

      await waitFor(() => {
        expect(screen.getByRole("status")).toHaveTextContent(
          "Comment deleted.",
        );
      });
    });

    it("closes the editor without saving when the text is unchanged", async () => {
      const { onUpdate } = renderOwn();

      fireEvent.click(
        screen.getByRole("button", { name: /^Edit your comment/ }),
      );
      fireEvent.click(screen.getByRole("button", { name: "Save comment" }));

      await waitFor(() => {
        expect(screen.queryByRole("textbox")).toBeNull();
      });
      expect(onUpdate).not.toHaveBeenCalled();
    });

    it("disables other actions while one comment is being edited", () => {
      render(
        <CommentList
          comments={[comment, { ...comment, id: "comment-3" }]}
          currentUserName="test_user"
          onUpdate={vi.fn()}
          onDelete={vi.fn()}
        />,
      );

      fireEvent.click(
        screen.getAllByRole("button", { name: /^Edit your comment/ })[0],
      );

      expect(
        screen.getByRole("button", { name: /^Edit your comment/ }),
      ).toBeDisabled();
      expect(
        screen.getByRole("button", { name: /^Delete your comment/ }),
      ).toBeDisabled();
    });
  });
});
