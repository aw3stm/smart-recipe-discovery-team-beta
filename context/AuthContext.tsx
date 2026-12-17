"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { AuthUser } from "@/types/AuthUser";

interface AuthContextType {
  user: AuthUser | null;
  login: (user: AuthUser) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem("flavorcraft-user");

      if (storedUser) {
        // Restore persisted user state after hydration.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.warn("Failed to restore cached user profile:", error);
    }
  }, []);

  function login(user: AuthUser) {
    setUser(user);

    try {
      localStorage.setItem("flavorcraft-user", JSON.stringify(user));
    } catch (error) {
      console.warn("Failed to cache user profile:", error);
    }
  }

  async function logout() {
    const response = await fetch("/api/auth/logout", {
      method: "POST",
    });

    if (!response.ok) {
      throw new Error("Logout failed. Please try again.");
    }

    setUser(null);

    try {
      localStorage.removeItem("flavorcraft-user");
    } catch (error) {
      console.warn("Failed to remove cached user profile:", error);
    }
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
