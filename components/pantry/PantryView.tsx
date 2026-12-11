"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { PantryListItem } from "@/types/PantryListItem";
import PantryList from "./PantryList";
import LoadingState from "@/components/states/LoadingState";
import ErrorState from "@/components/states/ErrorState";

type PantryState =
  | { status: "loading" }
  | { status: "success"; items: PantryListItem[] }
  | { status: "unauthorized" }
  | { status: "error" };

export default function PantryView() {
  const [state, setState] = useState<PantryState>({
    status: "loading",
  });

  const [attempt, setAttempt] = useState(0);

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
          !Array.isArray(result.data)
        ) {
          throw new Error("Invalid pantry response.");
        }

        if (!controller.signal.aborted) {
          setState({
            status: "success",
            items: result.data as PantryListItem[],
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

  if (state.status === "loading") {
    return <LoadingState message="Loading your pantry..." />;
  }

  if (state.status === "unauthorized") {
    return (
      <div className="space-y-2">
        <p role="alert">Please log in to access your pantry.</p>

        <Link href="/login" className="underline">
          Log in
        </Link>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <ErrorState
        message="Could not load your pantry. Please try again."
        onRetry={retry}
      />
    );
  }

  return <PantryList items={state.items} />;
}
