"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { RecipeComment } from "@/types/RecipeComment";
import { Button } from "@/components/ui/Button";
import EditIcon from "@/components/icons/EditIcon";
import DeleteIcon from "@/components/icons/DeleteIcon";
import CommentForm from "./CommentForm";

interface CommentListProps {
  comments: RecipeComment[];
  currentUserName?: string;
  onUpdate?: (id: string, text: string) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

type CommentAction =
  { type: "edit"; id: string } | { type: "delete"; id: string } | null;

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const LABEL_EXCERPT_LENGTH = 40;

function labelExcerpt(text: string): string {
  const singleLine = text.replace(/\s+/g, " ").trim();

  return singleLine.length > LABEL_EXCERPT_LENGTH
    ? `${singleLine.slice(0, LABEL_EXCERPT_LENGTH)}...`
    : singleLine;
}

function isValidAvatarUrl(url: string): boolean {
  try {
    const parsed = new URL(url);

    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export default function CommentList({
  comments,
  currentUserName,
  onUpdate,
  onDelete,
}: CommentListProps) {
  const [action, setAction] = useState<CommentAction>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [loginRequired, setLoginRequired] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const listRef = useRef<HTMLDivElement>(null);
  const previousActionRef = useRef<CommentAction>(null);

  useEffect(() => {
    const region = listRef.current;
    const previousAction = previousActionRef.current;

    if (!region || action === previousAction) {
      return;
    }

    previousActionRef.current = action;

    if (action?.type === "edit") {
      region.querySelector<HTMLTextAreaElement>("textarea")?.focus();
      return;
    }

    if (action?.type === "delete") {
      region
        .querySelector<HTMLButtonElement>("[data-comment-confirm-cancel]")
        ?.focus();
      return;
    }

    if (previousAction) {
      const originalButton = region.querySelector<HTMLButtonElement>(
        `button[data-comment-action="${previousAction.type}"][data-comment-id="${previousAction.id}"]`,
      );

      (originalButton ?? region).focus();
    }
  }, [action]);

  function closeAction() {
    setAction(null);
    setDeleteError("");
    setLoginRequired(false);
  }

  async function confirmDelete(id: string) {
    if (!onDelete || isDeleting) return;

    setIsDeleting(true);
    setDeleteError("");
    setLoginRequired(false);

    try {
      await onDelete(id);
      closeAction();
      setAnnouncement("Comment deleted.");
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "COMMENT_SESSION_EXPIRED"
      ) {
        setDeleteError("Your session has expired. Please log in again.");
        setLoginRequired(true);
      } else {
        setDeleteError("Unable to delete comment. Please try again.");
      }
    } finally {
      setIsDeleting(false);
    }
  }

  const status = (
    <p role="status" className="sr-only">
      {announcement}
    </p>
  );

  if (comments.length === 0) {
    return (
      <div ref={listRef} tabIndex={-1}>
        <p className="text-sm text-text">
          No comments yet. Be the first to share a tip!
        </p>

        {status}
      </div>
    );
  }

  return (
    <div ref={listRef} tabIndex={-1}>
      {status}

      <ul className="divide-y divide-border">
        {comments.map((comment) => {
          const date = dateFormatter.format(new Date(comment.created));
          const excerpt = labelExcerpt(comment.text);
          const isOwn =
            currentUserName !== undefined &&
            comment.author.name === currentUserName;

          return (
            <li key={comment.id} className="space-y-3 py-4">
              <div className="flex items-center gap-3">
                {comment.author.avatar?.url &&
                  isValidAvatarUrl(comment.author.avatar.url) && (
                    // External user avatars may originate from arbitrary hosts.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={comment.author.avatar.url}
                      alt=""
                      width={40}
                      height={40}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="size-10 shrink-0 rounded-full object-cover"
                    />
                  )}

                <div className="min-w-0">
                  <p className="font-semibold wrap-break-word">
                    {comment.author.name}
                  </p>

                  <time dateTime={comment.created} className="text-sm">
                    {date}
                  </time>
                </div>

                {isOwn && action?.id !== comment.id && (
                  <div className="ml-auto flex shrink-0 items-center gap-1">
                    {onUpdate && (
                      <Button
                        variant="icon"
                        aria-label={`Edit your comment: ${excerpt}`}
                        data-comment-action="edit"
                        data-comment-id={comment.id}
                        disabled={action !== null}
                        onClick={() =>
                          setAction({ type: "edit", id: comment.id })
                        }
                        className="shadow-none"
                      >
                        <EditIcon />
                      </Button>
                    )}

                    {onDelete && (
                      <Button
                        variant="icon"
                        aria-label={`Delete your comment: ${excerpt}`}
                        data-comment-action="delete"
                        data-comment-id={comment.id}
                        disabled={action !== null}
                        onClick={() =>
                          setAction({ type: "delete", id: comment.id })
                        }
                        className="shadow-none"
                      >
                        <DeleteIcon />
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {action?.id === comment.id &&
              action.type === "edit" &&
              onUpdate ? (
                <CommentForm
                  initialText={comment.text}
                  onCancel={closeAction}
                  onSubmit={async (text) => {
                    if (text !== comment.text) {
                      await onUpdate(comment.id, text);
                      setAnnouncement("Comment updated.");
                    }

                    closeAction();
                  }}
                />
              ) : (
                <p className="wrap-break-word whitespace-pre-wrap">
                  {comment.text}
                </p>
              )}

              {action?.id === comment.id && action.type === "delete" && (
                <div
                  role="group"
                  aria-label="Delete comment confirmation"
                  className="space-y-3"
                >
                  <p>Delete this comment?</p>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      disabled={isDeleting}
                      onClick={() => void confirmDelete(comment.id)}
                      className="min-h-11 min-w-11"
                    >
                      {isDeleting ? "Deleting..." : "Confirm delete"}
                    </Button>

                    <Button
                      variant="secondary"
                      disabled={isDeleting}
                      data-comment-confirm-cancel
                      onClick={closeAction}
                      className="min-h-11 min-w-11"
                    >
                      Cancel
                    </Button>
                  </div>

                  {deleteError && (
                    <p role="alert" className="text-sm text-red-600">
                      {deleteError}
                    </p>
                  )}

                  {loginRequired && (
                    <Link
                      href="/login"
                      className="inline-flex min-h-11 min-w-11 items-center font-medium text-primary-dark underline"
                    >
                      Log in again
                    </Link>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
