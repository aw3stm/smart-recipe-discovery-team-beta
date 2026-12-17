import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { buttonStyles } from "@/components/ui/Button";
import PantryView from "@/components/pantry/PantryView";
import { BookIcon } from "@/components/icons/BookIcon";
import ChevronLeftIcon from "@/components/icons/ChevronLeftIcon";

export const metadata: Metadata = {
  title: "My Pantry | FlavorCraft",
  description:
    "Manage your pantry ingredients, keep track of quantities and reduce food waste.",
};

export default async function PantryPage() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value;

  if (!accessToken?.trim()) {
    redirect("/login");
  }

  return (
    <>
      <Link href="/" className={`${buttonStyles("ghost", "sm")} min-h-11`}>
        <ChevronLeftIcon />
        Back to recipes
      </Link>

      <h1 className="mt-sm flex items-center gap-2">
        <span className="inline-flex shrink-0 [&>svg]:size-7">
          <BookIcon />
        </span>
        My Pantry
      </h1>
      <div className="mt-8">
        <PantryView />
      </div>
    </>
  );
}
