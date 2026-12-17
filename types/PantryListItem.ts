import type { PantryItem } from "./Pantry";

export type PantryListItem = Pick<
  PantryItem,
  "id" | "name" | "quantity" | "unit" | "category"
>;
