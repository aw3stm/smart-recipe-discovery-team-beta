import type { RegisterUserData } from "@/types/RegisterUserData";

const BASE_API = "https://v2.api.noroff.dev/auth";

export async function registerUser(user: RegisterUserData) {
  const response = await fetch(`${BASE_API}/register`, {
    method: "POST",
    body: JSON.stringify(user),
    headers: {
      "Content-Type": "application/json",
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.errors?.[0]?.message ?? "Failed to register user");
  }

  return data.data;
}
