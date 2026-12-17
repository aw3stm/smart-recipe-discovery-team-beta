"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { PantryListItem } from "@/types/PantryListItem";
import type { CreatePantryItemData } from "@/types/Pantry";
import PantryList from "./PantryList";
import PantryItemForm from "./PantryItemForm";
import LoadingState from "@/components/states/LoadingState";
import ErrorState from "@/components/states/ErrorState";
import Alert from "@/components/ui/Alert";

type PantryState =
  | { status: "loading" }
  | { status: "success"; items: PantryListItem[] }
  | { status: "unauthorized" }
  | { status: "error" };

type Feedback = {
  variant: "success" | "error";
  message: string;
  loginRequired?: boolean;
};

type Mutation =
  | { method: "POST"; data: CreatePantryItemData }
  | { method: "PUT"; id: string; data: CreatePantryItemData }
  | { method: "DELETE"; id: string };

function isPantryListItem(value: unknown): value is PantryListItem {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    value.id.trim().length > 0 &&
    "name" in value &&
    typeof value.name === "string" &&
    "quantity" in value &&
    typeof value.quantity === "number" &&
    Number.isFinite(value.quantity) &&
    "unit" in value &&
    typeof value.unit === "string" &&
    "category" in value &&
    typeof value.category === "string"
  );
}

export default function PantryView() {
  const [state, setState] = useState<PantryState>({
    status: "loading",
  });

  const [attempt, setAttempt] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [isMutating, setIsMutating] = useState(false);
  const mutationRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadPantry() {
      try {
        const response = await fetch("/api/pantry", {
          cache: "no-store",
          credentials: "same-origin",
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (response.status === 401) {
          setState({ status: "unauthorized" });
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load pantry.");
        }

        const result: unknown = await response.json();

        if (
          !result ||
          typeof result !== "object" ||
          !("data" in result) ||
          !Array.isArray(result.data) ||
          !result.data.every(isPantryListItem)
        ) {
          throw new Error("Invalid pantry response.");
        }

        if (!controller.signal.aborted) {
          setState({
            status: "success",
            items: result.data,
          });
        }
      } catch {
        if (!controller.signal.aborted) {
          setState({ status: "error" });
        }
      }
    }

    void loadPantry();

    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((previous) => previous + 1);
  }

  async function mutate(mutation: Mutation): Promise<void> {
    if (mutationRef.current) {
      throw new Error("Another pantry request is in progress.");
    }

    mutationRef.current = true;
    setIsMutating(true);
    setFeedback(null);

    let failureMessage =
      mutation.method === "DELETE"
        ? "Unable to delete your pantry item. Please try again."
        : "Unable to save your pantry item. Please try again.";

    let loginRequired = false;

    try {
      const endpoint =
        mutation.method === "POST"
          ? "/api/pantry"
          : `/api/pantry/${encodeURIComponent(mutation.id)}`;

      const response = await fetch(endpoint, {
        method: mutation.method,
        credentials: "same-origin",
        cache: "no-store",
        ...(mutation.method === "DELETE"
          ? {}
          : {
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(mutation.data),
            }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          failureMessage = "Your session has expired. Please log in again.";
          loginRequired = true;
        } else if (response.status === 403) {
          failureMessage = "You do not have permission to perform this action.";
        } else if (response.status === 404) {
          failureMessage =
            "This pantry item is no longer available. Please refresh your pantry.";
        } else if (response.status === 429) {
          failureMessage = "Too many requests. Please try again later.";
        }

        throw new Error(failureMessage);
      }

      if (mutation.method === "DELETE") {
        if (response.status !== 204) {
          throw new Error("Unexpected deletion response.");
        }

        setState((previous) =>
          previous.status === "success"
            ? {
                status: "success",
                items: previous.items.filter((item) => item.id !== mutation.id),
              }
            : previous,
        );

        setFeedback({
          variant: "success",
          message: "Ingredient removed from your pantry.",
        });

        return;
      }

      const result: unknown = await response.json();

      if (
        !result ||
        typeof result !== "object" ||
        !("data" in result) ||
        !isPantryListItem(result.data)
      ) {
        throw new Error("Invalid pantry response.");
      }

      const savedItem = result.data;

      if (mutation.method === "PUT" && savedItem.id !== mutation.id) {
        throw new Error("Unexpected pantry item ID.");
      }

      setState((previous) => {
        if (previous.status !== "success") return previous;

        const items =
          mutation.method === "POST"
            ? [
                ...previous.items.filter((item) => item.id !== savedItem.id),
                savedItem,
              ]
            : previous.items.map((item) =>
                item.id === savedItem.id ? savedItem : item,
              );

        return { status: "success", items };
      });

      setFeedback({
        variant: "success",
        message:
          mutation.method === "POST"
            ? "Ingredient added to your pantry."
            : "Pantry ingredient updated.",
      });
    } catch {
      setFeedback({
        variant: "error",
        message: failureMessage,
        loginRequired,
      });

      // Preserve the form draft when a mutation fails.
      throw new Error(failureMessage);
    } finally {
      mutationRef.current = false;
      setIsMutating(false);
    }
  }

  if (state.status === "loading") {
    return <LoadingState message="Loading your pantry..." />;
  }

  if (state.status === "unauthorized") {
    return (
      <div className="space-y-2">
        <p role="alert">Please log in to access your pantry.</p>

        <Link
          href="/login"
          className="inline-flex min-h-11 min-w-11 items-center justify-center underline"
        >
          Log in
        </Link>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="[&_button]:min-h-11 [&_button]:min-w-11">
        <ErrorState
          message="Could not load your pantry. Please try again."
          onRetry={retry}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="space-y-2">
          <Alert variant={feedback.variant} message={feedback.message} />

          {feedback.loginRequired && (
            <Link
              href="/login"
              className="inline-flex min-h-11 min-w-11 items-center justify-center underline"
            >
              Log in
            </Link>
          )}
        </div>
      )}

      <PantryList
        items={state.items}
        busy={isMutating}
        onUpdate={(id, data) => mutate({ method: "PUT", id, data })}
        onDelete={(id) => mutate({ method: "DELETE", id })}
      />

      <section
        aria-labelledby="add-pantry-heading"
        className="rounded-lg bg-foreground shadow-md"
      >
        <h2
          id="add-pantry-heading"
          className="flex items-center gap-3 rounded-t-lg bg-primary px-4 py-3 text-base font-semibold text-white"
        >
          <span
            aria-hidden="true"
            className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-primary"
          >
            +
          </span>
          Add new items
        </h2>

        <div className="space-y-4 p-4">
          {state.items.length === 0 && (
            <p>Add your first ingredient to get started.</p>
          )}

          <PantryItemForm
            disabled={isMutating}
            onSubmit={(data) => mutate({ method: "POST", data })}
          />
        </div>
      </section>
    </div>
  );
}
