"use client";

import { useEffect, useRef, useState } from "react";
import type { PantryListItem } from "@/types/PantryListItem";
import type { CreatePantryItemData } from "@/types/Pantry";
import { groupPantryItems } from "@/lib/pantry-grouping";
import EmptyState from "@/components/states/EmptyState";
import { Button } from "@/components/ui/Button";
import EditIcon from "@/components/icons/EditIcon";
import DeleteIcon from "@/components/icons/DeleteIcon";
import PantryItemForm from "./PantryItemForm";

interface PantryListProps {
  items: readonly PantryListItem[];
  onUpdate?: (id: string, data: CreatePantryItemData) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  busy?: boolean;
}

type ItemAction =
  { type: "edit"; id: string } | { type: "delete"; id: string } | null;

export default function PantryList({
  items,
  onUpdate,
  onDelete,
  busy = false,
}: PantryListProps) {
  const [action, setAction] = useState<ItemAction>(null);

  const listRef = useRef<HTMLElement>(null);
  const previousActionRef = useRef<ItemAction>(null);

  const groups = groupPantryItems(items);

  useEffect(() => {
    const region = listRef.current;
    const previousAction = previousActionRef.current;

    if (!region || busy || action === previousAction) {
      return;
    }

    previousActionRef.current = action;

    if (action?.type === "edit") {
      region
        .querySelector<HTMLInputElement>("[data-pantry-editor] input")
        ?.focus();

      return;
    }

    if (action?.type === "delete") {
      region
        .querySelector<HTMLButtonElement>("[data-pantry-confirm-cancel]")
        ?.focus();

      return;
    }

    if (previousAction) {
      const buttons = Array.from(
        region.querySelectorAll<HTMLButtonElement>(
          "button[data-pantry-action]",
        ),
      ).filter((button) => !button.disabled);

      const originalButton = buttons.find(
        (button) =>
          button.dataset.pantryId === previousAction.id &&
          button.dataset.pantryAction === previousAction.type,
      );

      const focusTarget = originalButton ?? buttons[0] ?? region;

      focusTarget.focus();
    }
  }, [action, busy]);

  async function confirmDelete(id: string) {
    if (!onDelete || busy) return;

    try {
      await onDelete(id);
      setAction(null);
    } catch {
      // PantryView handles mutation feedback.
      // Preserve the confirmation after failure.
    }
  }

  return (
    <section
      ref={listRef}
      tabIndex={-1}
      aria-label="Pantry ingredients"
      className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 lg:grid-cols-3"
    >
      {groups.length === 0 ? (
        <div className="col-span-full">
          <EmptyState message="Your pantry is empty." />
        </div>
      ) : (
        groups.map(({ category, items }) => (
          <div
            key={category}
            className="min-w-0 rounded-lg bg-foreground shadow-md lg:min-h-96"
          >
            <h2 className="rounded-t-lg bg-primary px-4 py-3 text-base font-semibold text-white">
              {category}
            </h2>

            <ul className="space-y-2 p-2">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-1 gap-y-2 rounded border border-border bg-foreground p-1"
                >
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 px-1 text-sm">
                    <span className="min-w-0 font-semibold wrap-break-word">
                      {item.name}
                    </span>

                    <span className="min-w-0 wrap-break-word">
                      {item.quantity} {item.unit}
                    </span>
                  </div>

                  {action?.id === item.id &&
                  action.type === "edit" &&
                  onUpdate ? (
                    <div
                      data-pantry-editor
                      className="col-span-full min-w-0 p-2"
                    >
                      <PantryItemForm
                        initialItem={item}
                        disabled={busy}
                        onCancel={() => setAction(null)}
                        onSubmit={async (data) => {
                          await onUpdate(item.id, data);
                          setAction(null);
                        }}
                      />
                    </div>
                  ) : action?.id === item.id && action.type === "delete" ? (
                    <div
                      role="group"
                      aria-label={`Delete ${item.name} confirmation`}
                      className="col-span-full space-y-3 p-2"
                    >
                      <p>Remove {item.name} from your pantry?</p>

                      <div className="flex flex-wrap gap-2">
                        <Button
                          disabled={busy}
                          onClick={() => void confirmDelete(item.id)}
                          className="min-h-11 min-w-11"
                        >
                          Confirm delete
                        </Button>

                        <Button
                          variant="secondary"
                          disabled={busy}
                          data-pantry-confirm-cancel
                          onClick={() => setAction(null)}
                          className="min-h-11 min-w-11"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center">
                      {onUpdate && (
                        <Button
                          variant="icon"
                          aria-label={`Edit ${item.name}`}
                          data-pantry-action="edit"
                          data-pantry-id={item.id}
                          disabled={busy || action !== null}
                          onClick={() =>
                            setAction({
                              type: "edit",
                              id: item.id,
                            })
                          }
                          className="shrink-0 shadow-none"
                        >
                          <EditIcon />
                        </Button>
                      )}

                      {onDelete && (
                        <Button
                          variant="icon"
                          aria-label={`Delete ${item.name}`}
                          data-pantry-action="delete"
                          data-pantry-id={item.id}
                          disabled={busy || action !== null}
                          onClick={() =>
                            setAction({
                              type: "delete",
                              id: item.id,
                            })
                          }
                          className="shrink-0 shadow-none"
                        >
                          <DeleteIcon />
                        </Button>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </section>
  );
}
