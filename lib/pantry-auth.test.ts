import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getPantryCredentials } from "./pantry-auth";

const { mockCookies, mockGetCookie } = vi.hoisted(() => ({
  mockCookies: vi.fn(),
  mockGetCookie: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("next/headers", () => ({
  cookies: mockCookies,
}));

describe("getPantryCredentials", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    vi.stubEnv("NOROFF_API_KEY", "mock-api-key");

    mockCookies.mockResolvedValue({
      get: mockGetCookie,
    });

    mockGetCookie.mockReturnValue({
      name: "accessToken",
      value: "mock-access-token",
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("retrieves credentials from the cookie and server environment", async () => {
    await expect(getPantryCredentials()).resolves.toEqual({
      accessToken: "mock-access-token",
      apiKey: "mock-api-key",
    });

    expect(mockCookies).toHaveBeenCalledTimes(1);
    expect(mockGetCookie).toHaveBeenCalledExactlyOnceWith("accessToken");
  });

  it.each([undefined, "", "   ", "invalid token"])(
    "rejects a missing or malformed access token: %j",
    async (token) => {
      mockGetCookie.mockReturnValue(
        token === undefined ? undefined : { name: "accessToken", value: token },
      );

      await expect(getPantryCredentials()).rejects.toMatchObject({
        name: "PantryAccessError",
        status: 401,
        message: "Please log in to access your pantry.",
      });
    },
  );

  it.each([undefined, "", "   ", "invalid key"])(
    "rejects a missing or malformed API key: %j",
    async (apiKey) => {
      vi.stubEnv("NOROFF_API_KEY", apiKey);

      await expect(getPantryCredentials()).rejects.toMatchObject({
        name: "PantryAccessError",
        status: 500,
        message: "The pantry service is currently unavailable.",
      });
    },
  );

  it("retrieves fresh credentials for each request", async () => {
    await expect(getPantryCredentials()).resolves.toEqual({
      accessToken: "mock-access-token",
      apiKey: "mock-api-key",
    });

    mockGetCookie.mockReturnValue({
      name: "accessToken",
      value: "another-user-token",
    });

    await expect(getPantryCredentials()).resolves.toEqual({
      accessToken: "another-user-token",
      apiKey: "mock-api-key",
    });

    expect(mockCookies).toHaveBeenCalledTimes(2);
  });

  it("prioritises missing authentication over server configuration errors", async () => {
    mockGetCookie.mockReturnValue(undefined);
    vi.stubEnv("NOROFF_API_KEY", undefined);

    await expect(getPantryCredentials()).rejects.toMatchObject({
      status: 401,
    });
  });
});
