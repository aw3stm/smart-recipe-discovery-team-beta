"use client";

import { useId, useRef, useState, type SubmitEvent } from "react";
import Input from "@/components/ui/form/Input";
import { Button } from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import { PANTRY_CATEGORIES, isPantryCategory } from "@/lib/pantry-categories";
import { validatePantryItem } from "@/lib/pantry-validation";
import type { CreatePantryItemData } from "@/types/Pantry";

interface PantryItemFormProps {
  initialItem?: CreatePantryItemData;
  onSubmit: (data: CreatePantryItemData) => Promise<void>;
  onCancel?: () => void;
  disabled?: boolean;
}

export default function PantryItemForm({
  initialItem,
  onSubmit,
  onCancel,
  disabled = false,
}: PantryItemFormProps) {
  const id = useId();

  const [name, setName] = useState(initialItem?.name ?? "");
  const [quantity, setQuantity] = useState(
    initialItem ? String(initialItem.quantity) : "",
  );
  const [unit, setUnit] = useState(initialItem?.unit ?? "");
  const [category, setCategory] = useState<string>(
    initialItem && isPantryCategory(initialItem.category)
      ? initialItem.category
      : "",
  );

  const hasUnsupportedCategory =
    initialItem !== undefined && !isPantryCategory(initialItem.category);

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const isEditing = Boolean(initialItem);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submittingRef.current || disabled) return;

    setError("");

    const data: CreatePantryItemData = {
      name: name.trim(),
      quantity: Number(quantity),
      unit: unit.trim(),
      category,
    };

    const validationError = validatePantryItem(data);

    if (validationError) {
      setError(validationError);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await onSubmit(data);

      if (!isEditing) {
        setName("");
        setQuantity("");
        setUnit("");
        setCategory("");
      }
    } catch {
      // PantryView handles API error feedback.
      // Preserve the user's input on failure.
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <form
      aria-label={isEditing ? "Edit pantry item" : "Add pantry item"}
      aria-busy={isSubmitting}
      onSubmit={handleSubmit}
      noValidate
      className="space-y-4"
    >
      <fieldset
        disabled={isSubmitting || disabled}
        className={
          isEditing
            ? "grid min-w-0 grid-cols-1 gap-3"
            : "grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.5fr)]"
        }
        onChange={() => setError("")}
      >
        <Input
          id={`${id}-name`}
          name="name"
          type="text"
          label="Ingredient name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          className="min-h-11 w-full"
        />

        <Input
          id={`${id}-quantity`}
          name="quantity"
          type="number"
          label="Quantity"
          step="any"
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
          required
          className="min-h-11 w-full"
        />

        <Input
          id={`${id}-unit`}
          name="unit"
          type="text"
          label="Unit"
          placeholder="e.g. kg, g, whole"
          value={unit}
          onChange={(event) => setUnit(event.target.value)}
          required
          className="min-h-11 w-full"
        />

        <div className="flex min-w-0 flex-col gap-2">
          <label htmlFor={`${id}-category`}>Category</label>

          <select
            id={`${id}-category`}
            name="category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            required
            className="min-h-11 w-full rounded-[5px] bg-white p-2 inset-shadow-[0_2px_4px_rgba(0,0,0,0.20)] md:p-4"
          >
            <option value="">
              {hasUnsupportedCategory
                ? "Choose a new category"
                : "Select category"}
            </option>

            {PANTRY_CATEGORIES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          {hasUnsupportedCategory && (
            <p className="text-sm">
              Current category: {initialItem.category}. Select an approved
              category before saving.
            </p>
          )}
        </div>
      </fieldset>

      {error && <Alert variant="error" message={error} />}

      <div
        className={
          isEditing
            ? "flex flex-wrap gap-2"
            : "flex flex-wrap justify-end gap-2"
        }
      >
        <Button
          type="submit"
          disabled={isSubmitting || disabled}
          className={
            isEditing
              ? "min-h-11 w-full"
              : "min-h-11 w-full sm:w-auto sm:min-w-44"
          }
        >
          {isSubmitting ? "Saving..." : isEditing ? "Save changes" : "Add item"}
        </Button>

        {onCancel && (
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            disabled={isSubmitting || disabled}
            className="min-h-11 w-full sm:w-auto"
          >
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
