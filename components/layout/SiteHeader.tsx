import Link from "next/link";
import MainNav from "@/components/layout/MainNav";
import AuthNav from "@/components/auth/AuthNav";

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-white shadow-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link
          href="/"
          className="flex min-h-11 items-center rounded-md font-logo text-xl font-semibold focus-visible:ring-2 focus-visible:ring-black focus-visible:outline-none"
        >
          FlavorCraft Labs
        </Link>
        <MainNav />
        <AuthNav />
      </div>
    </header>
  );
}
