"use client";

import Input from "@/components/ui/Input";
import Link from "next/link";
import { useState } from "react";
import type { RegisterUserData } from "@/types/RegisterUserData";
import type { ChangeEvent, SubmitEvent } from "react";
import { registerUser } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

function RegisterForm() {
  const router = useRouter();

  const [formData, setFormData] = useState<RegisterUserData>({
    name: "",
    email: "",
    password: "",
  });

  const [errors, setErrors] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [apiError, setApiError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setApiError("");

    const newErrors = {
      name: "",
      email: "",
      password: "",
    };

    if (formData.name.trim() === "") {
      newErrors.name = "Username is required";
    } else if (!/^[a-zA-Z0-9_]+$/.test(formData.name)) {
      newErrors.name = "Only letters, numbers and underscores are allowed";
    }

    if (formData.email.trim() === "") {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@stud\.noroff\.no$/i.test(formData.email)) {
      newErrors.email = "Please use a valid Noroff student email";
    }

    if (formData.password === "") {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 8) {
      newErrors.password = "Password must be at least 8 characters";
    }

    setErrors(newErrors);

    if (
      newErrors.name !== "" ||
      newErrors.email !== "" ||
      newErrors.password !== ""
    ) {
      return;
    }

    setIsLoading(true);

    try {
      await registerUser(formData);
      router.push("/login");
    } catch (error) {
      setApiError(
        error instanceof Error
          ? error.message
          : "Registration failed. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form noValidate className="flex flex-col gap-2" onSubmit={handleSubmit}>
      <Input
        id="username"
        type="text"
        name="name"
        label="Username"
        placeholder="What should we call you?"
        required
        autoComplete="username"
        value={formData.name}
        onChange={handleChange}
        error={errors.name}
      />

      <Input
        id="email"
        type="email"
        name="email"
        label="Email"
        placeholder="Your email goes here"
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
        placeholder="Your secret ingredient"
        required
        autoComplete="new-password"
        value={formData.password}
        onChange={handleChange}
        error={errors.password}
      />

      <div className="flex flex-col gap-2">
        {apiError && (
          <p role="alert" className="text-sm text-red-600">
            {apiError}
          </p>
        )}

        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={isLoading}
          className="mt-4"
        >
          {isLoading ? "Registering..." : "Let's get cooking!"}
        </Button>

        <p className="text-center">
          Already part of the kitchen?{" "}
          <Link href="/login" className="font-semibold text-primary">
            Log in
          </Link>
        </p>
      </div>
    </form>
  );
}

export default RegisterForm;
