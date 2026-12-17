"use client";

import { useId, useRef, useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/Button";
import Textarea from "@/components/ui/form/Textarea";
import { validateComment } from "@/lib/comment-validation";
import Link from "next/link";

interface CommentFormProps {
  onSubmit: (text: string) => Promise<void>;
}

export default function CommentForm({ onSubmit }: CommentFormProps) {
  const id = useId();

  const [text, setText] = useState("");
  const [validationError, setValidationError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [loginRequired, setLoginRequired] = useState(false);
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submittingRef = useRef(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submittingRef.current) {
      return;
    }

    setValidationError("");
    setSubmitError("");
    setLoginRequired(false);
    setSuccess("");

    const trimmedText = text.trim();
    const error = validateComment(trimmedText);

    if (error) {
      setValidationError(error);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await onSubmit(trimmedText);

      setText("");
      setSuccess("Comment added successfully.");
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "COMMENT_SESSION_EXPIRED"
      ) {
        setSubmitError("Your session has expired. Please log in again.");
        setLoginRequired(true);
      } else {
        setSubmitError("Unable to add comment. Please try again.");
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-busy={isSubmitting}
      className="space-y-4"
    >
      <Textarea
        id={id}
        name="comment"
        label="Your comment"
        placeholder="Share your tips and experiences..."
        value={text}
        required
        disabled={isSubmitting}
        error={validationError}
        onChange={(event) => {
          setText(event.target.value);
          setValidationError("");
          setSubmitError("");
          setSuccess("");
        }}
      />

      <p aria-live="assertive" aria-atomic="true" className="sr-only">
        {validationError}
      </p>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="w-full sm:w-auto"
      >
        {isSubmitting ? "Adding comment..." : "Add comment"}
      </Button>

      {submitError && (
        <p role="alert" className="text-sm text-red-600">
          {submitError}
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

      <p role="status" className="text-sm text-text">
        {success}
      </p>
    </form>
  );
}
