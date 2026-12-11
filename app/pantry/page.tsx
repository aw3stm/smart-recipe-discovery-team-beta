import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { buttonStyles } from "@/components/ui/Button";
import PantryView from "@/components/pantry/PantryView";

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
      <Link href="/" className={buttonStyles("ghost", "sm")}>
        Back to recipes
      </Link>

      <h1 className="mt-sm">My Pantry</h1>
      <div className="mt-8">
        <PantryView />
      </div>
    </>
  );
}
