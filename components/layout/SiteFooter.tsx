import Link from "next/link";
import CookieSettingsButton from "@/components/consent/CookieSettingsButton";

const linkClass =
  "underline underline-offset-2 hover:text-primary-dark focus-visible:rounded focus-visible:ring-2 focus-visible:ring-black focus-visible:outline-none";

export default function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto bg-white shadow-[0_-4px_6px_-1px_rgb(0_0_0/0.1)]">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-6 text-center">
        <div>
          {/* Mobile: 3 lines. From md (768px): 2 lines */}
          <p>
            &copy; {year} FlavorCraft Labs
            <span className="block md:inline">
              {" "}
              - a student project from Team Beta
            </span>
          </p>
          <p>
            Recipe data from the{" "}
            <a
              href="https://docs.noroff.dev/docs/v2/recipe-book/recipes"
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              Noroff Recipe Book API
              <span className="sr-only"> (opens in new tab)</span>
            </a>
          </p>
        </div>

        <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-6">
          <CookieSettingsButton />
          <Link
            href="/cookie-policy"
            className={`inline-flex min-h-11 items-center text-small ${linkClass}`}
          >
            Cookie Policy
          </Link>
        </div>
      </div>
    </footer>
  );
}
