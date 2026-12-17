import { beforeEach, describe, expect, it, vi } from "vitest";
import { getPantryCredentials, PantryAccessError } from "@/lib/pantry-auth";
import {
  createPantryItem,
  updatePantryItem,
  deletePantryItem,
  PantryApiError,
} from "@/lib/pantry";
import { POST } from "./route";
import { PUT, DELETE } from "./[id]/route";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/pantry-auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/pantry-auth")>()),
  getPantryCredentials: vi.fn(),
}));

vi.mock("@/lib/pantry", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/pantry")>()),
  createPantryItem: vi.fn(),
  updatePantryItem: vi.fn(),
  deletePantryItem: vi.fn(),
}));

const credentials = {
  accessToken: "test-token",
  apiKey: "test-api-key",
};

const data = {
  name: "Tomatoes",
  quantity: 2,
  unit: "whole",
  category: "Produce",
};

const item = {
  id: "pantry-item-1",
  ...data,
};

const apiItem = {
  ...item,
  owner: {
    name: "test-user",
    email: "test@example.com",
    bio: null,
    avatar: null,
    banner: null,
  },
  created: "2026-12-17T10:00:00Z",
  updated: "2026-12-17T10:00:00Z",
};

const context = {
  params: Promise.resolve({ id: item.id }),
};

function request(method: string, body?: unknown) {
  return new Request("http://localhost/api/pantry", {
    method,
    headers: {
      "Content-Type": "application/json",
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

beforeEach(() => {
  vi.resetAllMocks();

  vi.mocked(getPantryCredentials).mockResolvedValue(credentials);

  vi.mocked(createPantryItem).mockResolvedValue({
    data: apiItem,
    meta: {},
  });

  vi.mocked(updatePantryItem).mockResolvedValue({
    data: apiItem,
    meta: {},
  });

  vi.mocked(deletePantryItem).mockResolvedValue(undefined);
});

describe("Pantry mutation routes", () => {
  it.each([
    [{ quantity: 0.5 }, { quantity: 0.5 }],
    [{ name: " Milk " }, { name: "Milk" }],
    [{ unit: " litres " }, { unit: "litres" }],
    [{ category: "Dairy" }, { category: "Dairy" }],
    [
      { name: " Milk ", unit: " litres " },
      { name: "Milk", unit: "litres" },
    ],
  ])(
    "forwards only supplied, normalized PUT fields %j",
    async (payload, normalized) => {
      vi.mocked(updatePantryItem).mockResolvedValue({
        data: { ...apiItem, ...normalized },
        meta: {},
      });
      const response = await PUT(request("PUT", payload), context);

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        data: { ...item, ...normalized },
      });
      expect(updatePantryItem).toHaveBeenCalledExactlyOnceWith(
        credentials,
        item.id,
        normalized,
      );
    },
  );

  it.each([
    {},
    null,
    [],
    { owner: "someone" },
    { quantity: 2, owner: "someone" },
    { name: " " },
    { name: "a".repeat(101) },
    { quantity: 0 },
    { quantity: -1 },
    { quantity: "2" },
    { quantity: null },
    { unit: " " },
    { unit: "a".repeat(51) },
    { category: "Invalid" },
  ])(
    "rejects invalid partial PUT payloads %j before calling the service",
    async (payload) => {
      const response = await PUT(request("PUT", payload), context);
      expect(response.status).toBe(400);
      expect(updatePantryItem).not.toHaveBeenCalled();
    },
  );

  it("rejects malformed PUT JSON before calling the service", async () => {
    const response = await PUT(
      new Request("http://localhost/api/pantry", {
        method: "PUT",
        body: "{invalid",
      }),
      context,
    );
    expect(response.status).toBe(400);
    expect(updatePantryItem).not.toHaveBeenCalled();
  });

  it.each(["name", "quantity", "unit", "category"])(
    "still rejects POST without %s",
    async (field) => {
      const payload = Object.fromEntries(
        Object.entries(data).filter(([key]) => key !== field),
      );
      const response = await POST(request("POST", payload));
      expect(response.status).toBe(400);
      expect(createPantryItem).not.toHaveBeenCalled();
    },
  );

  it("creates an item and returns only client-safe fields", async () => {
    const response = await POST(request("POST", data));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ data: item });
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");

    expect(createPantryItem).toHaveBeenCalledExactlyOnceWith(credentials, data);
  });

  it("trims ingredient name and unit before creating", async () => {
    await POST(
      request("POST", {
        ...data,
        name: " Tomatoes ",
        unit: " whole ",
      }),
    );

    expect(createPantryItem).toHaveBeenCalledExactlyOnceWith(credentials, data);
  });

  it("updates an existing pantry item", async () => {
    const updated = { ...data, quantity: 0.5 };

    vi.mocked(updatePantryItem).mockResolvedValue({
      data: { ...apiItem, ...updated },
      meta: {},
    });

    const response = await PUT(request("PUT", updated), context);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: { ...item, ...updated },
    });

    expect(updatePantryItem).toHaveBeenCalledExactlyOnceWith(
      credentials,
      item.id,
      updated,
    );
  });

  it("deletes an item and returns an empty 204 response", async () => {
    const response = await DELETE(request("DELETE"), context);

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");

    expect(deletePantryItem).toHaveBeenCalledExactlyOnceWith(
      credentials,
      item.id,
    );
  });

  it.each([0, -1, "2", null])(
    "rejects invalid creation quantity %j",
    async (quantity) => {
      const response = await POST(request("POST", { ...data, quantity }));

      expect(response.status).toBe(400);
      expect(createPantryItem).not.toHaveBeenCalled();
    },
  );

  it("rejects invalid updates", async () => {
    const response = await PUT(request("PUT", { ...data, name: " " }), context);

    expect(response.status).toBe(400);
    expect(updatePantryItem).not.toHaveBeenCalled();
  });

  it("rejects invalid JSON", async () => {
    const response = await POST(
      new Request("http://localhost/api/pantry", {
        method: "POST",
        body: "{invalid",
      }),
    );

    expect(response.status).toBe(400);
    expect(createPantryItem).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated mutations", async () => {
    vi.mocked(getPantryCredentials).mockRejectedValue(
      new PantryAccessError("Authentication required.", 401),
    );

    expect((await POST(request("POST", data))).status).toBe(401);

    expect((await PUT(request("PUT", data), context)).status).toBe(401);

    expect((await DELETE(request("DELETE"), context)).status).toBe(401);

    expect(createPantryItem).not.toHaveBeenCalled();
    expect(updatePantryItem).not.toHaveBeenCalled();
    expect(deletePantryItem).not.toHaveBeenCalled();
  });

  it("handles missing items during deletion", async () => {
    vi.mocked(deletePantryItem).mockRejectedValue(
      new PantryApiError("Not found", "http", 404),
    );

    const response = await DELETE(request("DELETE"), context);

    expect(response.status).toBe(404);
  });

  it("handles upstream failures without exposing details", async () => {
    vi.mocked(createPantryItem).mockRejectedValue(
      new PantryApiError("Sensitive details", "network"),
    );

    const response = await POST(request("POST", data));

    expect(response.status).toBe(502);

    expect(await response.json()).toEqual({
      message: "Unable to save your pantry item. Please try again.",
    });
  });

  it.each([
    ["name", 101, "Ingredient name cannot exceed 100 characters."],
    ["unit", 51, "Unit cannot exceed 50 characters."],
  ])(
    "rejects oversized %s values before calling Noroff",
    async (field, length, message) => {
      const invalidData = {
        ...data,
        [field]: "a".repeat(length),
      };

      const postResponse = await POST(request("POST", invalidData));

      expect(postResponse.status).toBe(400);
      expect(await postResponse.json()).toEqual({ message });

      const putResponse = await PUT(request("PUT", invalidData), context);

      expect(putResponse.status).toBe(400);
      expect(await putResponse.json()).toEqual({ message });

      expect(createPantryItem).not.toHaveBeenCalled();
      expect(updatePantryItem).not.toHaveBeenCalled();
    },
  );
});
