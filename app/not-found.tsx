import type { Metadata } from "next";
import Link from "next/link";
import ChefHatIcon from "@/components/icons/ChefHatIcon";
import { buttonStyles } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Page not found | FlavorCraft",
};

export default function NotFound() {
  return (
    <section
      aria-labelledby="not-found-heading"
      className="mx-auto my-12 flex w-full max-w-[36rem] flex-col items-center gap-4 rounded-lg bg-foreground px-6 py-12 text-center shadow-md"
    >
      <span className="flex size-16 items-center justify-center rounded-full bg-secondary text-primary">
        <ChefHatIcon className="size-8" />
      </span>

      <p aria-hidden="true" className="text-5xl font-bold text-primary">
        404
      </p>

      <h1 id="not-found-heading">Page not found</h1>

      <p className="text-sm text-text">
        This page is off the menu. It may have moved, or the link is wrong.
      </p>

      <Link href="/" className={`${buttonStyles("primary")} mt-2`}>
        Back to recipes
      </Link>
    </section>
  );
}
