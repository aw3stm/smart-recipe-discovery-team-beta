import { getPantryCredentials } from "@/lib/pantry-auth";
import { updatePantryItem, deletePantryItem } from "@/lib/pantry";
import {
  json,
  invalidResponse,
  toListItem,
  readPantryUpdatePayload,
  handlePantryError,
} from "@/lib/pantry-route";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PUT(request: Request, { params }: RouteContext) {
  try {
    const credentials = await getPantryCredentials();
    const { id } = await params;
    const data = await readPantryUpdatePayload(request);

    const result = await updatePantryItem(credentials, id, data);

    if (result.data.id !== id) {
      invalidResponse();
    }

    return json({ data: toListItem(result.data) });
  } catch (error) {
    return handlePantryError(
      error,
      "Unable to save your pantry item. Please try again.",
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const credentials = await getPantryCredentials();
    const { id } = await params;

    await deletePantryItem(credentials, id);

    return new Response(null, {
      status: 204,
      headers: {
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return handlePantryError(
      error,
      "Unable to delete your pantry item. Please try again.",
    );
  }
}
