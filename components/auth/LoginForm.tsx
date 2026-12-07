"use client";

import Input from "@/components/ui/form/Input";
import Link from "next/link";
import { useState } from "react";
import type { LoginUserData } from "@/types/LoginUserData";
import type { ChangeEvent, SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import { useAuth } from "@/context/AuthContext";

function LoginForm() {
  const router = useRouter();
  const { login } = useAuth();

  const [formData, setFormData] = useState<LoginUserData>({
    email: "",
    password: "",
  });

  const [errors, setErrors] = useState({
    email: "",
    password: "",
  });

  const [apiError, setApiError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [apiSuccess, setApiSuccess] = useState("");

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isLoading || apiSuccess) return;

    setApiError("");

    const newErrors = {
      email: "",
      password: "",
    };

    if (formData.email.trim() === "") {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@stud\.noroff\.no$/i.test(formData.email)) {
      newErrors.email = "Please use a valid Noroff student email";
    }

    if (formData.password.trim() === "") {
      newErrors.password = "Password is required";
    }

    setErrors(newErrors);

    if (newErrors.email !== "" || newErrors.password !== "") {
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json().catch(() => {
        throw new Error("Login failed. Please try again.");
      });

      if (!response.ok) {
        throw new Error(data.message ?? "Login failed. Please try again.");
      }

      login(data);

      setApiSuccess("Login successful.\nRedirecting to home...");

      setTimeout(() => {
        router.push("/");
      }, 3000);
    } catch (error) {
      setApiError(
        error instanceof Error
          ? error.message
          : "Login failed. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form noValidate className="flex flex-col gap-2" onSubmit={handleSubmit}>
      <Input
        id="email"
        type="email"
        name="email"
        label="Email"
        placeholder="example@email.com"
        required
        autoComplete="email"
        value={formData.email}
        onChange={handleChange}
        error={errors.email}
      />

      <Input
        id="password"
        type="password"
        name="password"
        label="Password"
        placeholder="********"
        required
        autoComplete="current-password"
        value={formData.password}
        onChange={handleChange}
        error={errors.password}
      />

      <div className="flex flex-col gap-2">
        {apiError && <Alert variant="error" message={apiError} />}

        {apiSuccess && <Alert variant="success" message={apiSuccess} />}

        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={isLoading || !!apiSuccess}
          className="mt-4"
        >
          {isLoading ? "Logging in..." : "Login"}
        </Button>

        <p className="text-center">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="font-semibold text-primary">
            Register here
          </Link>
        </p>
      </div>
    </form>
  );
}

export default LoginForm;
