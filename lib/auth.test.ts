import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { registerUser } from "./auth";

const mockFetch = vi.fn();

const mockUser = {
  name: "test_user",
  email: "test@stud.noroff.no",
  password: "password123",
};

describe("Registration API service", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("fetch", mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends a POST request with the correct registration data", async () => {
    const mockResponse = {
      name: mockUser.name,
      email: mockUser.email,
    };

    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        data: mockResponse,
      }),
    });

    const result = await registerUser(mockUser);

    expect(mockFetch).toHaveBeenCalledTimes(1);

    expect(mockFetch).toHaveBeenCalledWith(
      "https://v2.api.noroff.dev/auth/register",
      {
        method: "POST",
        body: JSON.stringify(mockUser),
        headers: {
          "Content-Type": "application/json",
        },
      },
    );

    expect(result).toEqual(mockResponse);
  });

  it("throws the error message returned by the API", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      json: async () => ({
        errors: [{ message: "User already exists" }],
      }),
    });

    await expect(registerUser(mockUser)).rejects.toThrow("User already exists");
  });

  it("throws a fallback error when the API provides no error message", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      json: async () => ({}),
    });

    await expect(registerUser(mockUser)).rejects.toThrow(
      "Registration failed. Please try again.",
    );
  });

  it("handles network failures", async () => {
    mockFetch.mockRejectedValue(new Error("Network error"));

    await expect(registerUser(mockUser)).rejects.toThrow("Network error");
  });

  it("throws a user-friendly error for non-JSON responses", async () => {
    mockFetch.mockResolvedValue(
      new Response("<html>Bad Gateway</html>", {
        status: 502,
        headers: {
          "Content-Type": "text/html",
        },
      }),
    );

    await expect(registerUser(mockUser)).rejects.toThrow(
      "Registration failed. Please try again.",
    );
  });
});
