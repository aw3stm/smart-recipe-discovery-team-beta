"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Button, buttonStyles } from "@/components/ui/Button";
import Image from "next/image";

export default function AuthNav() {
  const { user, logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    setError("");
    setIsLoggingOut(true);

    try {
      await logout();
    } catch {
      setError("Logout failed. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        {user ? (
          <>
            <Button
              variant="primary"
              size="sm"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="min-h-11"
            >
              {isLoggingOut ? "Logging out..." : "Logout"}
            </Button>
          </>
        ) : (
          <Link
            href="/login"
            className={`${buttonStyles("primary", "sm")} min-h-11`}
          >
            <Image
              src="/icons/login-icon.svg"
              alt=""
              width={20}
              height={20}
              className="brightness-0 invert"
            />
            Log in
          </Link>
        )}
      </div>

      {error && <p role="alert">{error}</p>}
    </div>
  );
}
