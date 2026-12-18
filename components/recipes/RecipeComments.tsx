"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import type { RecipeComment } from "@/types/RecipeComment";
import { isCommentResponse, parseRecipeComment } from "@/lib/comment-response";
import CommentList from "./CommentList";
import CommentForm from "./CommentForm";
import CommentIcon from "@/components/icons/CommentIcon";

interface RecipeCommentsProps {
  recipeId: string;
}

type LoadStatus = "loading" | "success" | "error";

function mergeComments(comments: RecipeComment[]): RecipeComment[] {
  const unique = new Map(comments.map((comment) => [comment.id, comment]));

  return Array.from(unique.values()).sort(
    (a, b) => Date.parse(b.created) - Date.parse(a.created),
  );
}

function RecipeCommentsContent({ recipeId }: RecipeCommentsProps) {
  const { user } = useAuth();
  const headingId = useId();

  const [comments, setComments] = useState<RecipeComment[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");

  const endpoint = `/api/recipes/${recipeId}/comments`;

  useEffect(() => {
    const controller = new AbortController();

    async function loadComments() {
      try {
        const response = await fetch(endpoint, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to load comments.");
        }

        const result: unknown = await response.json();

        if (!isCommentResponse(result) || !Array.isArray(result.data)) {
          throw new Error("Invalid comments response.");
        }

        const loadedComments = result.data.map((value) =>
          parseRecipeComment(value, recipeId),
        );

        if (!loadedComments.every((comment) => comment !== null)) {
          throw new Error("Invalid comments response.");
        }

        if (!controller.signal.aborted) {
          setComments((current) =>
            mergeComments([...loadedComments, ...current]),
          );

          setStatus("success");
        }
      } catch {
        if (!controller.signal.aborted) {
          setStatus("error");
        }
      }
    }

    void loadComments();

    return () => controller.abort();
  }, [endpoint, recipeId]);

  async function handleSubmit(text: string): Promise<void> {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text }),
    });

    if (response.status === 401) {
      throw new Error("COMMENT_SESSION_EXPIRED");
    }

    if (!response.ok) {
      throw new Error("Failed to add comment.");
    }

    const result: unknown = await response.json();

    const comment = isCommentResponse(result)
      ? parseRecipeComment(result.data, recipeId)
      : null;

    if (!comment) {
      throw new Error("Invalid comments response.");
    }

    setComments((current) => mergeComments([...current, comment]));
  }

  async function handleUpdate(id: string, text: string): Promise<void> {
    const response = await fetch(`${endpoint}/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text }),
    });

    if (response.status === 401) {
      throw new Error("COMMENT_SESSION_EXPIRED");
    }

    if (!response.ok) {
      throw new Error("Failed to save comment.");
    }

    const result: unknown = await response.json();

    const comment = isCommentResponse(result)
      ? parseRecipeComment(result.data, recipeId)
      : null;

    if (!comment || comment.id !== id) {
      throw new Error("Invalid comments response.");
    }

    setComments((current) =>
      current.map((existing) => (existing.id === id ? comment : existing)),
    );
  }

  async function handleDelete(id: string): Promise<void> {
    const response = await fetch(`${endpoint}/${id}`, {
      method: "DELETE",
    });

    if (response.status === 401) {
      throw new Error("COMMENT_SESSION_EXPIRED");
    }

    if (!response.ok) {
      throw new Error("Failed to delete comment.");
    }

    setComments((current) => current.filter((comment) => comment.id !== id));
  }

  return (
    <section
      aria-labelledby={headingId}
      className="space-y-6 rounded-xl bg-foreground p-4 text-text shadow-sm md:p-6"
    >
      <h2
        id={headingId}
        className="flex items-center gap-2 text-2xl leading-8 font-semibold"
      >
        <CommentIcon />

        <span>
          Comments
          {(status === "success" || comments.length > 0) &&
            ` (${comments.length})`}
        </span>
      </h2>

      {status === "loading" && <p role="status">Loading comments...</p>}

      {status === "error" && (
        <p role="alert" className="text-sm text-red-600">
          Unable to load comments. Refresh the page to try again.
        </p>
      )}
      {(status === "success" || comments.length > 0) && (
        <CommentList
          comments={comments}
          currentUserName={user?.name}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
        />
      )}

      <div className="border-t border-border pt-6">
        {user ? (
          <CommentForm onSubmit={handleSubmit} />
        ) : (
          <Link
            href="/login"
            className="font-medium text-primary-dark underline"
          >
            Log in to leave a comment
          </Link>
        )}
      </div>
    </section>
  );
}

export default function RecipeComments({ recipeId }: RecipeCommentsProps) {
  return <RecipeCommentsContent key={recipeId} recipeId={recipeId} />;
}
