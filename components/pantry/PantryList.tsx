import type { PantryListItem } from "@/types/PantryListItem";
import { groupPantryItems } from "@/lib/pantry-grouping";
import EmptyState from "@/components/states/EmptyState";

interface PantryListProps {
  items: readonly PantryListItem[];
}

export default function PantryList({ items }: PantryListProps) {
  const groups = groupPantryItems(items);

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
                className="flex flex-wrap items-baseline justify-between gap-2"
              >
                <span>{item.name}</span>
                <span>
                  {item.quantity} {item.unit}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
