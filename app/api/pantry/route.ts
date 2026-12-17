import { getPantryCredentials } from "@/lib/pantry-auth";
import { getPantryItems, createPantryItem } from "@/lib/pantry";
import {
  json,
  invalidResponse,
  toListItem,
  readPantryPayload,
  handlePantryError,
} from "@/lib/pantry-route";
import type { PantryListItem } from "@/types/PantryListItem";

const PAGE_LIMIT = 100;
const MAX_PAGES = 100;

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
    return handlePantryError(
      error,
      "Unable to load your pantry. Please try again.",
    );
  }
}

export async function POST(request: Request) {
  try {
    const credentials = await getPantryCredentials();
    const data = await readPantryPayload(request);

    const result = await createPantryItem(credentials, data);

    return json({ data: toListItem(result.data) }, 201);
  } catch (error) {
    return handlePantryError(
      error,
      "Unable to save your pantry item. Please try again.",
    );
  }
}
