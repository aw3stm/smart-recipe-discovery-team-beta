import FormContainer from "@/components/ui/form/FormContainer";
import Image from "next/image";
import type { Metadata } from "next";
import LoginForm from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Login | FlavorCraft",
  description:
    "Log in to your FlavorCraft account to access your favorite recipes and find your next delicious meal.",
};

function LoginPage() {
  return (
    <div className="mx-auto flex w-full flex-col items-center gap-6 font-medium">
      <div className="text-center">
        <h1 className="flex items-center justify-center gap-2">
          <span aria-hidden="true">
            <Image
              src="/icons/login-icon.svg"
              alt=""
              width={24}
              height={24}
              className="h-6 w-6"
            />
          </span>
          Login
        </h1>
        <p>Log in to access your account</p>
      </div>

      <FormContainer>
        <LoginForm />
      </FormContainer>
    </div>
  );
}

export default LoginPage;
