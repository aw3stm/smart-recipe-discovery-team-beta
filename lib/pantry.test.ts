import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// Next.js resolves this build-time boundary; unit tests run outside Next.js.
vi.mock("server-only", () => ({}));
import {
  createPantryItem,
  deletePantryItem,
  getPantryItems,
  PantryApiError,
  updatePantryItem,
} from "./pantry";
import type {
  CreatePantryItemData,
  PantryCredentials,
  PantryItem,
  PantryItemsResponse,
  PantryListOptions,
  UpdatePantryItemData,
} from "@/types/Pantry";

const base = "https://v2.api.noroff.dev/recipe-book/pantry";
const credentials = { accessToken: "test-token", apiKey: "test-key" };
const input: CreatePantryItemData = {
  name: "Rice",
  quantity: 2,
  unit: "kg",
  category: "Grains",
};
const item: PantryItem = {
  ...input,
  id: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  owner: {
    name: "tester",
    email: "test@stud.noroff.no",
    bio: null,
    avatar: null,
    banner: null,
  },
  created: "2026-03-12T08:00:00.000Z",
  updated: "2026-03-12T08:00:00.000Z",
};
const page: PantryItemsResponse = {
  data: [item],
  meta: {
    isFirstPage: true,
    isLastPage: true,
    currentPage: 1,
    previousPage: null,
    nextPage: null,
    pageCount: 1,
    totalCount: 1,
  },
};
const mockFetch = vi.fn<typeof fetch>();
const headers = {
  Authorization: "Bearer test-token",
  "X-Noroff-API-Key": "test-key",
  Accept: "application/json",
};

beforeEach(() => {
  mockFetch.mockReset();
  vi.stubGlobal("fetch", mockFetch);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Pantry API", () => {
  it("fetches a page with authentication and no shared caching", async () => {
    mockFetch.mockResolvedValue(Response.json(page));
    expect(await getPantryItems(credentials)).toEqual(page);
    expect(mockFetch).toHaveBeenCalledExactlyOnceWith(base, {
      method: "GET",
      headers,
      cache: "no-store",
      redirect: "error",
    });
  });

  it("preserves an empty pantry and its metadata", async () => {
    const empty = { data: [], meta: { ...page.meta, totalCount: 0 } };
    mockFetch.mockResolvedValue(Response.json(empty));
    expect(await getPantryItems(credentials)).toEqual(empty);
  });

  it("returns pagination metadata without silently fetching every page", async () => {
    const first = {
      ...page,
      meta: {
        ...page.meta,
        isLastPage: false,
        nextPage: 2,
        pageCount: 2,
        totalCount: 2,
      },
    };
    const second = {
      data: [{ ...item, id: "second-item", name: "Wheat" }],
      meta: {
        ...first.meta,
        isFirstPage: false,
        isLastPage: true,
        currentPage: 2,
        previousPage: 1,
        nextPage: null,
      },
    };
    mockFetch
      .mockResolvedValueOnce(Response.json(first))
      .mockResolvedValueOnce(Response.json(second));
    const options = {
      page: 1,
      limit: 1,
      sort: "name",
      sortOrder: "asc",
    } satisfies PantryListOptions;
    const result = await getPantryItems(credentials, options);
    expect(result).toEqual(first);
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(result.meta.nextPage).toBe(2);
    const nextResult = await getPantryItems(credentials, {
      ...options,
      page: result.meta.nextPage!,
    });
    expect(nextResult).toEqual(second);
    expect(nextResult.meta.nextPage).toBeNull();
    expect(mockFetch.mock.calls.map(([url]) => url)).toEqual([
      `${base}?page=1&limit=1&sort=name&sortOrder=asc`,
      `${base}?page=2&limit=1&sort=name&sortOrder=asc`,
    ]);
  });

  it("creates an item with a JSON body", async () => {
    mockFetch.mockResolvedValue(
      Response.json({ data: item, meta: {} }, { status: 201 }),
    );
    expect(await createPantryItem(credentials, input)).toEqual({
      data: item,
      meta: {},
    });
    expect(mockFetch).toHaveBeenCalledExactlyOnceWith(base, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(input),
      cache: "no-store",
      redirect: "error",
    });
  });

  it.each([
    { quantity: 5 },
    { name: "Brown rice", unit: "g", category: "Grains" },
    input,
  ])("updates only supplied fields: %j", async (data) => {
    const updated = { ...item, ...data };
    mockFetch.mockResolvedValue(Response.json({ data: updated, meta: {} }));
    expect(await updatePantryItem(credentials, item.id, data)).toEqual({
      data: updated,
      meta: {},
    });
    expect(mockFetch).toHaveBeenCalledExactlyOnceWith(`${base}/${item.id}`, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(data),
      cache: "no-store",
      redirect: "error",
    });
  });

  it("deletes without ever parsing the empty response", async () => {
    const response = new Response(null, { status: 204 });
    const json = vi.spyOn(response, "json");
    mockFetch.mockResolvedValue(response);
    await expect(
      deletePantryItem(credentials, item.id),
    ).resolves.toBeUndefined();
    expect(json).not.toHaveBeenCalled();
    expect(mockFetch).toHaveBeenCalledExactlyOnceWith(`${base}/${item.id}`, {
      method: "DELETE",
      headers,
      cache: "no-store",
      redirect: "error",
    });
  });

  it("does not reuse one user's credentials for another", async () => {
    mockFetch.mockImplementation(async () => Response.json(page));
    await getPantryItems(credentials);
    await getPantryItems({ ...credentials, accessToken: "another-test-token" });
    expect(mockFetch.mock.calls[1][1]?.headers).toMatchObject({
      Authorization: "Bearer another-test-token",
    });
  });

  it.each([
    undefined,
    { ...credentials, accessToken: "" },
    { ...credentials, apiKey: " " },
    { ...credentials, accessToken: "bad\r\nheader" },
  ])(
    "rejects missing or malformed credentials without fetching",
    async (value) => {
      await expect(
        getPantryItems(value as PantryCredentials),
      ).rejects.toMatchObject({ kind: "credentials", status: null });
      expect(mockFetch).not.toHaveBeenCalled();
    },
  );

  const operations = [
    () => getPantryItems(credentials),
    () => createPantryItem(credentials, input),
    () => updatePantryItem(credentials, item.id, { quantity: 5 }),
    () => deletePantryItem(credentials, item.id),
  ];
  it.each([400, 401, 403, 404, 429, 500])(
    "preserves HTTP %i consistently across CRUD operations",
    async (status) => {
      mockFetch.mockImplementation(async () =>
        Response.json(
          { errors: [{ message: "Upstream private detail" }], statusCode: 999 },
          { status },
        ),
      );
      for (const operation of operations) {
        await expect(operation()).rejects.toMatchObject({
          name: "PantryApiError",
          kind: "http",
          status,
        });
      }
    },
  );

  it("reports an invalid access token as HTTP 401 without leaking the upstream body", async () => {
    mockFetch.mockResolvedValue(
      Response.json(
        { errors: [{ message: credentials.accessToken }] },
        { status: 401 },
      ),
    );
    await expect(getPantryItems(credentials)).rejects.toMatchObject({
      message: "Pantry authentication failed.",
      status: 401,
    });
  });

  it("handles non-JSON HTTP errors without parsing their bodies", async () => {
    const response = new Response("<html>Failure</html>", { status: 500 });
    const json = vi.spyOn(response, "json");
    mockFetch.mockResolvedValue(response);
    await expect(getPantryItems(credentials)).rejects.toMatchObject({
      kind: "http",
      status: 500,
    });
    expect(json).not.toHaveBeenCalled();
  });

  it("normalizes network failures without exposing raw error details", async () => {
    mockFetch.mockRejectedValue(new Error(credentials.accessToken));
    for (const operation of operations) {
      await expect(operation()).rejects.toMatchObject({
        kind: "network",
        status: null,
        message: "Unable to reach the pantry API.",
      });
    }
  });

  it("reports invalid JSON on successful responses", async () => {
    mockFetch.mockResolvedValue(new Response("not JSON", { status: 200 }));
    await expect(getPantryItems(credentials)).rejects.toMatchObject({
      kind: "response",
      status: 200,
    });
  });

  it("rejects an unexpected deletion success status", async () => {
    mockFetch.mockResolvedValue(Response.json({}));
    await expect(deletePantryItem(credentials, item.id)).rejects.toMatchObject({
      kind: "response",
      status: 200,
    });
  });

  it.each([
    null,
    [],
    "unexpected",
    {},
    { meta: page.meta },
    { data: null, meta: page.meta },
    { data: item, meta: page.meta },
    { data: [null], meta: page.meta },
    { data: [{}], meta: page.meta },
    { data: [{ ...item, id: 1 }], meta: page.meta },
    { data: [], meta: null },
    { data: [], meta: [] },
    { data: [] },
    { data: [], meta: {} },
  ])("rejects malformed successful list envelope %j", async (body) => {
    mockFetch.mockResolvedValue(Response.json(body));
    await expect(getPantryItems(credentials)).rejects.toMatchObject({
      name: "PantryApiError",
      kind: "response",
      status: 200,
      message: "Invalid pantry API response.",
    });
  });

  it.each([
    { isFirstPage: "true" },
    { isLastPage: null },
    { currentPage: 0 },
    { pageCount: -1 },
    { totalCount: 1.5 },
    { previousPage: "1" },
    { nextPage: "2" },
    { nextPage: 0 },
    { nextPage: undefined },
  ])("rejects malformed pagination metadata %j", async (meta) => {
    mockFetch.mockResolvedValue(
      Response.json({ ...page, meta: { ...page.meta, ...meta } }),
    );
    await expect(getPantryItems(credentials)).rejects.toMatchObject({
      kind: "response",
      status: 200,
    });
  });

  it.each([
    null,
    [],
    {},
    { meta: {} },
    { data: null, meta: {} },
    { data: [], meta: {} },
    { data: {}, meta: {} },
    { data: { id: " " }, meta: {} },
    { data: { id: 1 }, meta: {} },
    { data: item },
    { data: item, meta: null },
    { data: item, meta: [] },
  ])("rejects malformed successful mutation envelope %j", async (body) => {
    mockFetch.mockImplementation(async () =>
      Response.json(body, { status: 201 }),
    );
    await expect(createPantryItem(credentials, input)).rejects.toMatchObject({
      kind: "response",
      status: 201,
    });
    await expect(
      updatePantryItem(credentials, item.id, { quantity: 5 }),
    ).rejects.toMatchObject({ kind: "response", status: 201 });
  });

  describe.each([
    {
      method: "GET",
      status: 200,
      invoke: () => getPantryItems(credentials),
    },
    {
      method: "POST",
      status: 201,
      invoke: () => createPantryItem(credentials, input),
    },
    {
      method: "PUT",
      status: 200,
      invoke: () => updatePantryItem(credentials, item.id, { quantity: 5 }),
    },
  ])("$method response item validation", ({ method, status, invoke }) => {
    it("accepts a valid item with populated owner fields", async () => {
      const populatedItem: PantryItem = {
        ...item,
        quantity: 1.5,
        owner: {
          ...item.owner,
          bio: "Recipe enthusiast",
          avatar: {
            url: "https://example.com/avatar.webp",
            alt: "Profile avatar",
          },
          banner: {
            url: "https://example.com/banner.webp",
            alt: "Profile banner",
          },
        },
      };

      const body =
        method === "GET"
          ? { data: [populatedItem], meta: page.meta }
          : { data: populatedItem, meta: {} };

      mockFetch.mockResolvedValue(Response.json(body, { status }));

      await expect(invoke()).resolves.toEqual(body);
    });

    it.each([
      {
        label: "Ole's reproduced malformed item",
        data: { id: "item-1", quantity: "2" },
      },
      {
        label: "missing name",
        data: { ...item, name: undefined },
      },
      {
        label: "string quantity",
        data: { ...item, quantity: "2" },
      },
      {
        label: "null quantity",
        data: { ...item, quantity: null },
      },
      {
        label: "invalid unit",
        data: { ...item, unit: 2 },
      },
      {
        label: "invalid category",
        data: { ...item, category: null },
      },
      {
        label: "missing creation timestamp",
        data: { ...item, created: undefined },
      },
      {
        label: "invalid update timestamp type",
        data: { ...item, updated: 123 },
      },
      {
        label: "missing owner",
        data: { ...item, owner: undefined },
      },
      {
        label: "invalid owner name",
        data: { ...item, owner: { ...item.owner, name: null } },
      },
      {
        label: "invalid owner email",
        data: { ...item, owner: { ...item.owner, email: 123 } },
      },
      {
        label: "invalid owner bio",
        data: { ...item, owner: { ...item.owner, bio: false } },
      },
      {
        label: "malformed avatar",
        data: {
          ...item,
          owner: { ...item.owner, avatar: { url: "image.webp" } },
        },
      },
      {
        label: "malformed banner",
        data: {
          ...item,
          owner: {
            ...item.owner,
            banner: { url: "image.webp", alt: 123 },
          },
        },
      },
    ])("rejects $label", async ({ data }) => {
      const body =
        method === "GET"
          ? { data: [data], meta: page.meta }
          : { data, meta: {} };

      mockFetch.mockResolvedValue(Response.json(body, { status }));

      const result = invoke();

      await expect(result).rejects.toBeInstanceOf(PantryApiError);
      await expect(result).rejects.toMatchObject({
        kind: "response",
        status,
        message: "Invalid pantry API response.",
      });
    });
  });

  it("preserves additional POST response metadata", async () => {
    const body = {
      data: item,
      meta: {
        requestId: "test-request",
        extra: true,
      },
    };

    mockFetch.mockResolvedValue(Response.json(body, { status: 201 }));

    const result = await createPantryItem(credentials, input);

    expect(result).toEqual(body);
    expect(result.meta.requestId).toBe("test-request");
  });

  it("preserves additional PUT response metadata", async () => {
    const body = {
      data: { ...item, quantity: 5 },
      meta: {
        requestId: "test-update",
        extra: true,
      },
    };

    mockFetch.mockResolvedValue(Response.json(body));

    const result = await updatePantryItem(credentials, item.id, {
      quantity: 5,
    });

    expect(result).toEqual(body);
    expect(result.meta.requestId).toBe("test-update");
  });

  it("accepts additive response fields and zero-count pagination", async () => {
    const empty = {
      data: [],
      meta: { ...page.meta, pageCount: 0, totalCount: 0, extra: true },
      extra: true,
    };
    mockFetch.mockResolvedValueOnce(Response.json(empty));
    expect(await getPantryItems(credentials)).toEqual(empty);
    const single = { data: { ...item, extra: true }, meta: {}, extra: true };
    mockFetch.mockResolvedValueOnce(Response.json(single));
    expect(await createPantryItem(credentials, input)).toEqual(single);
  });

  it.each([
    "",
    " ",
    "../pantry",
    "a/b",
    "a?b",
    "a#b",
    ".",
    "..",
    "a\\b",
    "\ud800",
  ])("rejects unsafe identifier %j before fetching", async (id) => {
    await expect(deletePantryItem(credentials, id)).rejects.toBeInstanceOf(
      PantryApiError,
    );
    await expect(
      updatePantryItem(credentials, id, { quantity: 1 }),
    ).rejects.toMatchObject({ kind: "validation" });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("encodes opaque string identifiers without imposing an undocumented UUID rule", async () => {
    mockFetch.mockResolvedValue(new Response(null, { status: 204 }));
    await deletePantryItem(credentials, "item%one");
    expect(mockFetch.mock.calls[0][0]).toBe(`${base}/item%25one`);
  });

  it.each([
    {},
    null,
    [],
    { quantity: undefined },
    { quantity: NaN },
    { quantity: Infinity },
    { quantity: "2" },
    { name: null },
    { owner: "other-user" },
    { quantity: 2, extra: true },
  ])("rejects malformed update %j", async (data) => {
    await expect(
      updatePantryItem(credentials, item.id, data as UpdatePantryItemData),
    ).rejects.toMatchObject({ kind: "validation" });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("rejects incomplete create payloads", async () => {
    await expect(
      createPantryItem(credentials, { name: "Rice" } as CreatePantryItemData),
    ).rejects.toMatchObject({ kind: "validation" });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it.each([{ page: 0 }, { limit: -1 }, { page: 1.5 }, { limit: Infinity }])(
    "rejects invalid pagination %j",
    async (options) => {
      await expect(getPantryItems(credentials, options)).rejects.toMatchObject({
        kind: "validation",
      });
      expect(mockFetch).not.toHaveBeenCalled();
    },
  );

  it.each([
    { sort: "unknown" },
    { sort: "" },
    { sort: null },
    { sort: 1 },
    { sortOrder: "ascending" },
    { sortOrder: "ASC" },
    { sortOrder: null },
    { sortOrder: 1 },
  ])("rejects invalid sorting %j before fetching", async (options) => {
    await expect(
      getPantryItems(credentials, options as unknown as PantryListOptions),
    ).rejects.toMatchObject({ kind: "validation", status: null });
    expect(mockFetch).not.toHaveBeenCalled();
  });
});
