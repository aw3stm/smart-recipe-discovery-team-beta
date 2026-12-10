import { NextResponse } from "next/server";
import { getPantryCredentials, PantryAccessError } from "@/lib/pantry-auth";
import { getPantryItems, PantryApiError } from "@/lib/pantry";
import type { PantryItem } from "@/types/Pantry";

type PantryListItem = Pick<
  PantryItem,
  "id" | "name" | "quantity" | "unit" | "category"
>;

const PAGE_LIMIT = 100;
const MAX_PAGES = 100;

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}

function invalidResponse(): never {
  throw new PantryApiError("Invalid pantry API response.", "response");
}

function toListItem(item: PantryItem): PantryListItem {
  if (
    typeof item.name !== "string" ||
    typeof item.quantity !== "number" ||
    !Number.isFinite(item.quantity) ||
    typeof item.unit !== "string" ||
    typeof item.category !== "string"
  ) {
    invalidResponse();
  }

  return {
    id: item.id,
    name: item.name,
    quantity: item.quantity,
    unit: item.unit,
    category: item.category,
  };
}

export async function GET() {
  try {
    const credentials = await getPantryCredentials();
    const items: PantryListItem[] = [];

    let page = 1;

    while (page <= MAX_PAGES) {
      const { data, meta } = await getPantryItems(credentials, {
        page,
        limit: PAGE_LIMIT,
        sort: "id",
        sortOrder: "asc",
      });

      if (
        meta.currentPage !== page ||
        meta.isLastPage !== (meta.nextPage === null)
      ) {
        invalidResponse();
      }

      items.push(...data.map(toListItem));

      if (meta.nextPage === null) {
        return json({ data: items });
      }

      if (meta.nextPage !== page + 1) {
        invalidResponse();
      }

      page = meta.nextPage;
    }

    invalidResponse();
  } catch (error) {
    if (error instanceof PantryAccessError) {
      return json({ message: error.message }, error.status);
    }

    if (error instanceof PantryApiError) {
      switch (error.status) {
        case 401:
          return json({ message: "Please log in to access your pantry." }, 401);

        case 403:
          return json({ message: "Unable to access your pantry." }, 403);

        case 429:
          return json(
            { message: "Too many requests. Please try again later." },
            429,
          );

        default:
          return json(
            { message: "Unable to load your pantry. Please try again." },
            502,
          );
      }
    }

    return json({ message: "An unexpected pantry error occurred." }, 500);
  }
}
