"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { useAuth } from "@/context/AuthContext";
import { BookIcon } from "@/components/icons/BookIcon";
import { CloseIcon } from "@/components/icons/CloseIcon";
import { EnvelopeIcon } from "@/components/icons/EnvelopeIcon";
import { HeartIcon } from "@/components/icons/HeartIcon";
import { InfoIcon } from "@/components/icons/InfoIcon";
import { LoginIcon } from "@/components/icons/LoginIcon";
import { LogoutIcon } from "@/components/icons/LogoutIcon";
import { MenuIcon } from "@/components/icons/MenuIcon";
import { RegisterIcon } from "@/components/icons/RegisterIcon";

type NavItem = {
  href: string;
  label: string;
  Icon: ComponentType;
  authOnly?: boolean;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/favorites", label: "My Favorites", Icon: HeartIcon },
  { href: "/pantry", label: "My Pantry", Icon: BookIcon, authOnly: true },
  { href: "/about", label: "About us", Icon: InfoIcon },
  { href: "/contact", label: "Contact", Icon: EnvelopeIcon },
];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2";

// Desktop: underline grows under the text on hover
const ghostLink = `inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 font-semibold text-text ${focusRing}`;

// Mobile: bigger touch targets, primary colour on hover and for the current page
const mobileLink = `flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-md px-3 text-lg font-semibold text-text transition-colors hover:text-primary aria-[current=page]:bg-secondary aria-[current=page]:text-primary-dark ${focusRing}`;

const primaryButton = `inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md bg-primary px-5 text-h4 font-semibold text-white shadow-md hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;

const iconButton = `inline-flex size-11 cursor-pointer items-center justify-center rounded-md transition-colors hover:text-primary ${focusRing}`;

export default function MainNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const isLoggedIn = user !== null;

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const hamburgerRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const hasOpened = useRef(false);

  const visibleItems = NAV_ITEMS.filter((item) => !item.authOnly || isLoggedIn);
  const current = (href: string) => (pathname === href ? "page" : undefined);
  const closeMenu = () => setIsMenuOpen(false);

  async function handleLogout() {
    setLogoutError(null);
    setIsLoggingOut(true);

    try {
      await logout();
      closeMenu();
      router.push("/");
    } catch {
      setLogoutError("Logout failed. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  }

  // Focus: into the menu when it opens, back to the hamburger when it closes
  useEffect(() => {
    if (isMenuOpen) {
      hasOpened.current = true;
      closeButtonRef.current?.focus();
    } else if (hasOpened.current) {
      hamburgerRef.current?.focus();
    }
  }, [isMenuOpen]);

  // Escape closes, Tab stays inside the menu, page doesn't scroll behind it,
  // and the menu closes if the screen grows to desktop size
  useEffect(() => {
    if (!isMenuOpen) return;

    document.body.style.overflow = "hidden";

    const desktopQuery = window.matchMedia("(width >= 64rem)"); // same as Tailwind lg

    function onDesktopChange(event: MediaQueryListEvent) {
      if (event.matches) setIsMenuOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;

      const focusables = panelRef.current.querySelectorAll<HTMLElement>(
        "a[href], button:not([disabled])",
      );
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    desktopQuery.addEventListener("change", onDesktopChange);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      desktopQuery.removeEventListener("change", onDesktopChange);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [isMenuOpen]);

  return (
    <>
      {/* ---------- Desktop (≥1024px) ---------- */}
      <div className="hidden flex-1 items-center justify-between gap-4 lg:flex">
        <nav aria-label="Main" className="mx-auto">
          <ul className="flex items-center gap-1">
            {visibleItems.map(({ href, label, Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={current(href)}
                  className={ghostLink}
                >
                  <Icon />
                  <span className="underline-text">{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex min-w-40 flex-col items-end">
          <AuthActions
            variant="desktop"
            isLoggedIn={isLoggedIn}
            isLoggingOut={isLoggingOut}
            current={current}
            onLogout={handleLogout}
            onNavigate={closeMenu}
          />
          {logoutError && (
            <p role="alert" className="mt-1 text-small text-error">
              {logoutError}
            </p>
          )}
        </div>
      </div>

      {/* ---------- Hamburger (tablet + mobile) ---------- */}
      <button
        ref={hamburgerRef}
        type="button"
        aria-label="Open menu"
        aria-expanded={isMenuOpen}
        aria-controls="mobile-menu"
        onClick={() => setIsMenuOpen(true)}
        className={`ml-auto lg:hidden ${iconButton} ${isMenuOpen ? "invisible" : ""}`}
      >
        <MenuIcon />
      </button>

      {/* ---------- Menu panel (slides in from the right, covers the header) ---------- */}
      <div hidden={!isMenuOpen} className="lg:hidden">
        <div
          aria-hidden="true"
          onClick={closeMenu}
          className="fixed inset-0 z-40 bg-black/40"
        />

        <div
          id="mobile-menu"
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed top-0 right-0 z-50 flex h-dvh w-80 max-w-[85vw] flex-col overflow-y-auto bg-white px-6 pt-3 pb-8 shadow-xl"
        >
          <div className="flex min-h-16 items-center justify-end">
            <button
              ref={closeButtonRef}
              type="button"
              aria-label="Close menu"
              onClick={closeMenu}
              className={iconButton}
            >
              <CloseIcon />
            </button>
          </div>

          <nav aria-label="Mobile" className="mt-4">
            <ul className="flex flex-col gap-2">
              {visibleItems.map(({ href, label, Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={current(href)}
                    onClick={closeMenu}
                    className={mobileLink}
                  >
                    <Icon />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <hr className="my-6 border-0 border-t-2 border-primary" />

          <AuthActions
            variant="mobile"
            isLoggedIn={isLoggedIn}
            isLoggingOut={isLoggingOut}
            current={current}
            onLogout={handleLogout}
            onNavigate={closeMenu}
          />
          {logoutError && (
            <p role="alert" className="mt-2 text-small text-error">
              {logoutError}
            </p>
          )}
        </div>
      </div>
    </>
  );
}

type AuthActionsProps = {
  variant: "desktop" | "mobile";
  isLoggedIn: boolean;
  isLoggingOut: boolean;
  current: (href: string) => "page" | undefined;
  onLogout: () => Promise<void>;
  onNavigate: () => void;
};

function AuthActions({
  variant,
  isLoggedIn,
  isLoggingOut,
  current,
  onLogout,
  onNavigate,
}: AuthActionsProps) {
  const isDesktop = variant === "desktop";

  if (isLoggedIn) {
    return (
      <button
        type="button"
        onClick={() => void onLogout()}
        disabled={isLoggingOut}
        aria-busy={isLoggingOut}
        className={isDesktop ? primaryButton : mobileLink}
      >
        <LogoutIcon />
        {isLoggingOut ? "Logging out..." : "Log out"}
      </button>
    );
  }

  return (
    <ul
      className={isDesktop ? "flex items-center gap-3" : "flex flex-col gap-2"}
    >
      <li>
        <Link
          href="/register"
          aria-current={current("/register")}
          onClick={onNavigate}
          className={isDesktop ? ghostLink : mobileLink}
        >
          <RegisterIcon />
          {isDesktop ? (
            <span className="underline-text">Register</span>
          ) : (
            "Register"
          )}
        </Link>
      </li>
      <li>
        <Link
          href="/login"
          aria-current={current("/login")}
          onClick={onNavigate}
          className={isDesktop ? primaryButton : mobileLink}
        >
          <LoginIcon />
          Log in
        </Link>
      </li>
    </ul>
  );
}
