import Link from "next/link";
import MainNav from "@/components/layout/MainNav";

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-white shadow-md">
      <div className="relative mx-auto flex min-h-16 w-full max-w-6xl items-center justify-between gap-4 px-4">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-md font-logo text-2xl font-semibold focus-visible:ring-2 focus-visible:ring-black focus-visible:outline-none"
        >
          FlavorCraft Labs
        </Link>
        <MainNav />
      </div>
    </header>
  );
}
