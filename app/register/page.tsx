import Input from "@/components/ui/Input";
import FormContainer from "@/components/ui/FormContainer";
import Link from "next/link";
import Image from "next/image";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Register | FlavorCraft",
  description:
    "Join the FlavorCraft community, discover delicious recipes and save your favorites.",
};

function RegisterPage() {
  return (
    <div className="mx-auto flex w-full flex-col items-center gap-6">
      <div className="text-center">
        <h1 className="flex items-center justify-center gap-2">
          <span aria-hidden="true">
            <Image
              src="/icons/user-pencil-icon.svg"
              alt=""
              width={24}
              height={24}
            />
          </span>
          Register
        </h1>
        <p>There&apos;s room at our table</p>
      </div>

      <FormContainer>
        <form className="flex flex-col gap-2">
          <Input
            id="username"
            type="text"
            name="username"
            label="Username"
            placeholder="What should we call you?"
            required
            autoComplete="username"
          />

          <Input
            id="email"
            type="email"
            name="email"
            label="Email"
            placeholder="Your email goes here"
            required
            autoComplete="email"
          />

          <Input
            id="password"
            type="password"
            name="password"
            label="Password"
            placeholder="Your secret ingredient"
            required
            autoComplete="new-password"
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
      </FormContainer>
    </div>
  );
}

export default RegisterPage;
