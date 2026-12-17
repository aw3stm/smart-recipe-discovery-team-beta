"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import Textarea from "@/components/ui/form/Textarea";

interface CommentFormProps {
  onSubmit: (text: string) => Promise<void>;
}

export default function CommentForm({ onSubmit }: CommentFormProps) {
  const id = useId();

  const [text, setText] = useState("");
  const [validationError, setValidationError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submittingRef = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submittingRef.current) {
      return;
    }

    setValidationError("");
    setSubmitError("");
    setSuccess("");

    const trimmedText = text.trim();

    if (!trimmedText) {
      setValidationError("Comment cannot be empty.");
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await onSubmit(trimmedText);

      setText("");
      setSuccess("Comment added successfully.");
    } catch {
      setSubmitError("Unable to add comment. Please try again.");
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

      <p role="status" className="text-sm text-text">
        {success}
      </p>
    </form>
  );
}
