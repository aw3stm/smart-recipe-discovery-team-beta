import FormContainer from "@/components/ui/form/FormContainer";
import Image from "next/image";
import type { Metadata } from "next";
import RegisterForm from "../../components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Register | FlavorCraft",
  description:
    "Join the FlavorCraft community, discover delicious recipes and save your favorites.",
};

function RegisterPage() {
  return (
    <div className="mx-auto flex w-full flex-col items-center gap-6 font-medium">
      <div className="text-center">
        <h1 className="flex items-center justify-center gap-2">
          <span aria-hidden="true">
            <Image
              src="/icons/user-pencil-icon.svg"
              alt=""
              width={24}
              height={24}
              className="h-6 w-6"
            />
          </span>
          Register
        </h1>
        <p>There&apos;s room at our table</p>
      </div>

      <FormContainer>
        <RegisterForm />
      </FormContainer>
    </div>
  );
}

export default RegisterPage;
