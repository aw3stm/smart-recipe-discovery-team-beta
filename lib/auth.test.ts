import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { registerUser, loginUser } from "./auth";

const mockFetch = vi.fn();

const mockRegisterUser = {
  name: "test_user",
  email: "test@stud.noroff.no",
  password: "password123",
};

const mockLoginUser = {
  email: "test@stud.noroff.no",
  password: "password123",
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", mockFetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Registration API service", () => {
  it("sends a POST request with the correct registration data", async () => {
    const mockResponse = {
      name: mockRegisterUser.name,
      email: mockRegisterUser.email,
    };

    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        data: mockResponse,
      }),
    });

    const result = await registerUser(mockRegisterUser);

    expect(mockFetch).toHaveBeenCalledTimes(1);

    expect(mockFetch).toHaveBeenCalledWith(
      "https://v2.api.noroff.dev/auth/register",
      {
        method: "POST",
        body: JSON.stringify(mockRegisterUser),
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

    await expect(registerUser(mockRegisterUser)).rejects.toThrow(
      "User already exists",
    );
  });

  it("throws a fallback error when the API provides no error message", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      json: async () => ({}),
    });

    await expect(registerUser(mockRegisterUser)).rejects.toThrow(
      "Registration failed. Please try again.",
    );
  });

  it("handles network failures", async () => {
    mockFetch.mockRejectedValue(new Error("Network error"));

    await expect(registerUser(mockRegisterUser)).rejects.toThrow(
      "Network error",
    );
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

    await expect(registerUser(mockRegisterUser)).rejects.toThrow(
      "Registration failed. Please try again.",
    );
  });
});

describe("Login API service", () => {
  it("sends a POST request with the correct login data", async () => {
    const mockResponse = {
      name: "my_username",
      email: mockLoginUser.email,
      avatar: {
        url: "https://img.service.com/avatar.jpg",
        alt: "My avatar alt text",
      },
      banner: {
        url: "https://img.service.com/banner.jpg",
        alt: "My banner alt text",
      },
      accessToken: "mock-access-token",
    };

    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        data: mockResponse,
      }),
    });

    const result = await loginUser(mockLoginUser);

    expect(mockFetch).toHaveBeenCalledTimes(1);

    expect(mockFetch).toHaveBeenCalledWith(
      "https://v2.api.noroff.dev/auth/login",
      {
        method: "POST",
        body: JSON.stringify(mockLoginUser),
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
        errors: [{ message: "Invalid credentials" }],
      }),
    });

    await expect(loginUser(mockLoginUser)).rejects.toThrow(
      "Invalid credentials",
    );
  });

  it("throws a fallback error when the API provides no error message", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      json: async () => ({}),
    });

    await expect(loginUser(mockLoginUser)).rejects.toThrow(
      "Login failed. Please try again.",
    );
  });

  it("handles network failures", async () => {
    mockFetch.mockRejectedValue(new Error("Network error"));

    await expect(loginUser(mockLoginUser)).rejects.toThrow("Network error");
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

    await expect(loginUser(mockLoginUser)).rejects.toThrow(
      "Login failed. Please try again.",
    );
  });
});
