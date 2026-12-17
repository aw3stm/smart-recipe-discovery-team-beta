"use client";

import { useState } from "react";
import type { PantryListItem } from "@/types/PantryListItem";
import type { CreatePantryItemData } from "@/types/Pantry";
import { groupPantryItems } from "@/lib/pantry-grouping";
import EmptyState from "@/components/states/EmptyState";
import { Button } from "@/components/ui/Button";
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
  const groups = groupPantryItems(items);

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

  if (groups.length === 0) {
    return <EmptyState message="Your pantry is empty." />;
  }

  return (
    <section aria-label="Pantry ingredients" className="space-y-4">
      {groups.map(({ category, items }) => (
        <div key={category} className="space-y-2">
          <h2>{category}</h2>

          <ul className="space-y-2">
            {items.map((item) => (
              <li
                key={item.id}
                className="space-y-3 rounded-lg border border-border bg-foreground p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="min-w-0 wrap-break-word">{item.name}</span>

                  <span>
                    {item.quantity} {item.unit}
                  </span>
                </div>

                {action?.id === item.id &&
                action.type === "edit" &&
                onUpdate ? (
                  <PantryItemForm
                    initialItem={item}
                    disabled={busy}
                    onCancel={() => setAction(null)}
                    onSubmit={async (data) => {
                      await onUpdate(item.id, data);
                      setAction(null);
                    }}
                  />
                ) : action?.id === item.id && action.type === "delete" ? (
                  <div
                    role="group"
                    aria-label={`Delete ${item.name} confirmation`}
                    className="space-y-3"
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
                        onClick={() => setAction(null)}
                        className="min-h-11 min-w-11"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {onUpdate && (
                      <Button
                        variant="secondary"
                        aria-label={`Edit ${item.name}`}
                        disabled={busy || action !== null}
                        onClick={() =>
                          setAction({
                            type: "edit",
                            id: item.id,
                          })
                        }
                        className="min-h-11 min-w-11"
                      >
                        Edit
                      </Button>
                    )}

                    {onDelete && (
                      <Button
                        variant="secondary"
                        aria-label={`Delete ${item.name}`}
                        disabled={busy || action !== null}
                        onClick={() =>
                          setAction({
                            type: "delete",
                            id: item.id,
                          })
                        }
                        className="min-h-11 min-w-11"
                      >
                        Delete
                      </Button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
