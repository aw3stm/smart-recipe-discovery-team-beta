"use client";
import Input from "@/components/ui/Input";
import Link from "next/link";
import { useState } from "react";
import type { RegisterUserData } from "@/types/RegisterUserData";
import type { ChangeEvent } from "react";

function RegisterForm() {
  const [formData, setFormData] = useState<RegisterUserData>({
    name: "",
    email: "",
    password: "",
  });

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  return (
    <form className="flex flex-col gap-2">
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
      />

      <div className="flex flex-col gap-2">
        <button
          type="submit"
          className="mt-4 rounded-[5px] bg-[#888888] p-2 md:p-4"
        >
          Let&apos;s get cooking!
        </button>

        <p className="text-center">
          Already part of the kitchen? <Link href="/login">Log in</Link>
        </p>
      </div>
    </form>
  );
}

export default RegisterForm;
