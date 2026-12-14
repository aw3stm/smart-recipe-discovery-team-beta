import type { LoginResponse } from "@/types/LoginResponse";

export type AuthUser = Omit<LoginResponse, "accessToken">;
