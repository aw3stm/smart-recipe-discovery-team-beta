import "server-only";

import { cookies } from "next/headers";
import type { PantryCredentials } from "@/types/Pantry";

export class PantryAccessError extends Error {
  constructor(
    message: string,
    public readonly status: 401 | 500,
  ) {
    super(message);
    this.name = "PantryAccessError";
  }
}

function isValidCredential(value: unknown): value is string {
  return (
    typeof value === "string" && value.length > 0 && !/[^\x21-\x7e]/.test(value)
  );
}

export async function getPantryCredentials(): Promise<PantryCredentials> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;

  if (!isValidCredential(accessToken)) {
    throw new PantryAccessError("Please log in to access your pantry.", 401);
  }

  const apiKey = process.env.NOROFF_API_KEY;

  if (!isValidCredential(apiKey)) {
    throw new PantryAccessError(
      "The pantry service is currently unavailable.",
      500,
    );
  }

  return { accessToken, apiKey };
}
