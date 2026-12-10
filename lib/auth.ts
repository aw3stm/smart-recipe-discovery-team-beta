import type { RegisterUserData } from "@/types/RegisterUserData";
import type { LoginUserData } from "@/types/LoginUserData";
import type { LoginResponse } from "@/types/LoginResponse";

const BASE_API = "https://v2.api.noroff.dev/auth";

export class AuthError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export async function registerUser(user: RegisterUserData) {
  const response = await fetch(`${BASE_API}/register`, {
    method: "POST",
    body: JSON.stringify(user),
    headers: {
      "Content-Type": "application/json",
    },
  });

  const data = await response.json().catch(() => {
    throw new Error("Registration failed. Please try again.");
  });

  if (!response.ok) {
    throw new Error(
      data.errors?.[0]?.message ?? "Registration failed. Please try again.",
    );
  }

  return data.data;
}

export async function loginUser(user: LoginUserData): Promise<LoginResponse> {
  const response = await fetch(`${BASE_API}/login`, {
    method: "POST",
    body: JSON.stringify(user),
    headers: {
      "Content-Type": "application/json",
    },
  });

  const data = await response.json().catch(() => {
    throw new Error("Login failed. Please try again.");
  });

  if (!response.ok) {
    throw new AuthError(
      data.errors?.[0]?.message ?? "Login failed. Please try again.",
      response.status,
    );
  }

  return data.data;
}
