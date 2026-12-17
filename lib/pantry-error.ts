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
