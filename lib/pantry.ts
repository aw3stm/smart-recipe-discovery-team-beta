import "server-only";
import type {
  CreatePantryItemData,
  PantryCredentials,
  PantryItem,
  PantryItemResponse,
  PantryItemsResponse,
  PantryListOptions,
  UpdatePantryItemData,
} from "@/types/Pantry";

const BASE_API = "https://v2.api.noroff.dev/recipe-book/pantry";
type ErrorKind = "credentials" | "validation" | "http" | "network" | "response";

export class PantryApiError extends Error {
  constructor(
    message: string,
    public readonly kind: ErrorKind,
    public readonly status: number | null = null,
  ) {
    super(message);
    this.name = "PantryApiError";
  }
}

function invalidRequest(): never {
  throw new PantryApiError("Invalid pantry request.", "validation");
}

function itemPath(id: string): string {
  // IDs are documented as strings, so do not assume UUID-only identifiers.
  if (
    typeof id !== "string" ||
    !id.trim() ||
    id !== id.trim() ||
    /[\s/\\?#]/.test(id) ||
    id === "." ||
    id === ".."
  ) {
    return invalidRequest();
  }
  try {
    return `/${encodeURIComponent(id)}`;
  } catch {
    return invalidRequest();
  }
}

const fields = ["name", "quantity", "unit", "category"] as const;

function validateData(data: unknown, partial: boolean): void {
  if (typeof data !== "object" || data === null || Array.isArray(data))
    invalidRequest();
  const entries = Object.entries(data);
  if (!entries.length || (!partial && entries.length !== fields.length))
    invalidRequest();
  for (const [key, value] of entries) {
    if (!fields.some((field) => field === key)) invalidRequest();
    if (key === "quantity") {
      if (typeof value !== "number" || !Number.isFinite(value))
        invalidRequest();
    } else if (typeof value !== "string") {
      invalidRequest();
    }
  }
}

async function request(
  credentials: PantryCredentials,
  method: "GET" | "POST" | "PUT" | "DELETE",
  path = "",
  data?: CreatePantryItemData | UpdatePantryItemData,
): Promise<Response> {
  // Per-call credentials only: no shared session state or browser storage.
  if (
    !credentials ||
    [credentials.accessToken, credentials.apiKey].some(
      (value) =>
        typeof value !== "string" ||
        !value.trim() ||
        /[^\x21-\x7e]/.test(value),
    )
  ) {
    throw new PantryApiError(
      "Pantry credentials are missing or malformed.",
      "credentials",
    );
  }
  let response: Response;
  try {
    response = await fetch(`${BASE_API}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${credentials.accessToken}`,
        "X-Noroff-API-Key": credentials.apiKey,
        Accept: "application/json",
        ...(data === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(data === undefined ? {} : { body: JSON.stringify(data) }),
      cache: "no-store",
      redirect: "error",
    });
  } catch {
    // Do not propagate raw errors that might contain request credentials.
    throw new PantryApiError("Unable to reach the pantry API.", "network");
  }
  if (!response.ok) {
    // HTTP status is authoritative; error bodies may be HTML or contain sensitive input.
    throw new PantryApiError(
      response.status === 401
        ? "Pantry authentication failed."
        : `Pantry request failed (HTTP ${response.status}).`,
      "http",
      response.status,
    );
  }
  return response;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNullableMedia(value: unknown): boolean {
  return (
    value === null ||
    (isObject(value) &&
      typeof value.url === "string" &&
      typeof value.alt === "string")
  );
}

function isPantryOwner(value: unknown): boolean {
  return (
    isObject(value) &&
    typeof value.name === "string" &&
    typeof value.email === "string" &&
    (value.bio === null || typeof value.bio === "string") &&
    isNullableMedia(value.avatar) &&
    isNullableMedia(value.banner)
  );
}

function isPantryItem(value: unknown): value is PantryItem {
  return (
    isObject(value) &&
    typeof value.id === "string" &&
    !!value.id.trim() &&
    typeof value.name === "string" &&
    typeof value.quantity === "number" &&
    Number.isFinite(value.quantity) &&
    typeof value.unit === "string" &&
    typeof value.category === "string" &&
    typeof value.created === "string" &&
    typeof value.updated === "string" &&
    isPantryOwner(value.owner)
  );
}

function isIntegerAtLeast(value: unknown, minimum: number): boolean {
  return (
    typeof value === "number" && Number.isSafeInteger(value) && value >= minimum
  );
}

function hasPaginationMeta(meta: Record<string, unknown>): boolean {
  return (
    typeof meta.isFirstPage === "boolean" &&
    typeof meta.isLastPage === "boolean" &&
    isIntegerAtLeast(meta.currentPage, 1) &&
    isIntegerAtLeast(meta.pageCount, 0) &&
    isIntegerAtLeast(meta.totalCount, 0) &&
    (meta.previousPage === null || isIntegerAtLeast(meta.previousPage, 1)) &&
    (meta.nextPage === null || isIntegerAtLeast(meta.nextPage, 1))
  );
}

async function readJson(
  response: Response,
  layout: "list",
): Promise<PantryItemsResponse>;
async function readJson(
  response: Response,
  layout: "item",
): Promise<PantryItemResponse>;
async function readJson(
  response: Response,
  layout: "list" | "item",
): Promise<PantryItemsResponse | PantryItemResponse> {
  try {
    const result: unknown = await response.json();
    if (!isObject(result) || !isObject(result.meta)) throw new Error();
    if (layout === "list") {
      if (
        !Array.isArray(result.data) ||
        !result.data.every(isPantryItem) ||
        !hasPaginationMeta(result.meta)
      )
        throw new Error();
    } else if (!isPantryItem(result.data)) {
      throw new Error();
    }
    // Validate required response fields while tolerating additive API properties.
    return result as unknown as PantryItemsResponse | PantryItemResponse;
  } catch {
    throw new PantryApiError(
      "Invalid pantry API response.",
      "response",
      response.status,
    );
  }
}

/** Fetch one page; follow meta.nextPage explicitly when more items are needed. */
export async function getPantryItems(
  credentials: PantryCredentials,
  options: PantryListOptions = {},
): Promise<PantryItemsResponse> {
  const query = new URLSearchParams();
  for (const key of ["page", "limit"] as const) {
    const value = options[key];
    if (value !== undefined) {
      if (!Number.isSafeInteger(value) || value < 1) invalidRequest();
      query.set(key, String(value));
    }
  }
  if (options.sort !== undefined) {
    if (
      ![...fields, "id", "owner", "created", "updated"].includes(options.sort)
    )
      invalidRequest();
    query.set("sort", options.sort);
  }
  if (options.sortOrder !== undefined) {
    if (options.sortOrder !== "asc" && options.sortOrder !== "desc")
      invalidRequest();
    query.set("sortOrder", options.sortOrder);
  }
  const suffix = query.size ? `?${query}` : "";
  return readJson(await request(credentials, "GET", suffix), "list");
}

export async function createPantryItem(
  credentials: PantryCredentials,
  data: CreatePantryItemData,
): Promise<PantryItemResponse> {
  validateData(data, false);
  return readJson(await request(credentials, "POST", "", data), "item");
}

export async function updatePantryItem(
  credentials: PantryCredentials,
  id: string,
  data: UpdatePantryItemData,
): Promise<PantryItemResponse> {
  const path = itemPath(id);
  validateData(data, true);
  return readJson(await request(credentials, "PUT", path, data), "item");
}

export async function deletePantryItem(
  credentials: PantryCredentials,
  id: string,
): Promise<void> {
  const response = await request(credentials, "DELETE", itemPath(id));
  if (response.status !== 204) {
    throw new PantryApiError(
      "Expected an empty pantry deletion response.",
      "response",
      response.status,
    );
  }
}
