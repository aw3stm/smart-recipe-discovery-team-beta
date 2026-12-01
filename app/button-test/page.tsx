import Link from "next/link";
import { Button, buttonStyles } from "@/components/ui/Button";
import { RegisterIcon } from "@/components/icons/RegisterIcon";
import { LoginIcon } from "@/components/icons/LoginIcon";

export default function ButtonTestPage() {
  return (
    <main className="flex flex-col gap-8 p-8">
      <h1 className="text-lg font-black">Button test</h1>

      <section className="flex flex-wrap items-center gap-4">
        <h2 className="w-full font-bold">Variants</h2>
        <Button>Primary button</Button>
        <Button variant="secondary">Secondary button</Button>
        <Button variant="icon" aria-label="Save to favorites">
          <svg className="size-6" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M19.282,1.904c-2.57-.85-5.459.56-7.282,3.266-1.824-2.706-4.712-4.116-7.282-3.266C1.427,2.993-.087,6.582,1.339,10.891c1.425,4.307,10.661,11.453,10.661,11.453,0,0,9.236-7.146,10.661-11.453s-.088-7.897-3.379-8.986h0Z"
              fill="none"
              stroke="currentColor"
              strokeMiterlimit={10}
            />
          </svg>
        </Button>
      </section>

      <section className="flex flex-wrap items-center gap-4">
        <h2 className="w-full font-bold">Sizes</h2>
        <Button size="sm">Add comment</Button>
        <Button size="md">Log in</Button>
      </section>

      <section className="flex flex-wrap items-center gap-4">
        <h2 className="w-full font-bold">Disabled</h2>
        <Button disabled>Primary button</Button>
        <Button variant="secondary" disabled>
          Secondary button
        </Button>
      </section>

      <section className="flex flex-wrap items-center gap-4">
        <h2 className="w-full font-bold">Link styled as button</h2>
        <Link href="/" className={buttonStyles("ghost", "sm")}>
          ← Back to recipes
        </Link>
      </section>

      <div className="flex items-center gap-4">
        <Link href="/register" className={buttonStyles("ghost")}>
          <RegisterIcon />
          Register
        </Link>

        <Link href="/login" className={buttonStyles("primary")}>
          <LoginIcon />
          Log in
        </Link>
      </div>
    </main>
  );
}
