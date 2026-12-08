"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { useAuth } from "@/components/context/AuthContext";
import { BookIcon } from "@/components/icons/BookIcon";
import { CloseIcon } from "@/components/icons/CloseIcon";
import { EnvelopeIcon } from "@/components/icons/EnvelopeIcon";
import { HeartIcon } from "@/components/icons/HeartIcon";
import { InfoIcon } from "@/components/icons/InfoIcon";
import { LoginIcon } from "@/components/icons/LoginIcon";
import { LogoutIcon } from "@/components/icons/LogoutIcon";
import { MenuIcon } from "@/components/icons/MenuIcon";
import { RegisterIcon } from "../icons/RegisterIcon";
import { buttonStyles } from "../ui/Button";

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

// min-h-11 = 44px touch target
const plainLink = `inline-flex min-h-11 font-semibold items-center gap-2 rounded-md px-3 font-medium hover:bg-background aria-[current=page]:bg-border ${focusRing}`;

const primaryButton = `inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-5 text-h4 font-semibold text-white shadow-md hover:bg-primary-dark ${focusRing}`;

export default function MainNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { isLoggedIn, isReady, logout } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const hamburgerRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const hasOpened = useRef(false);

  const visibleItems = NAV_ITEMS.filter((item) => !item.authOnly || isLoggedIn);
  const current = (href: string) => (pathname === href ? "page" : undefined);
  const closeMenu = () => setIsMenuOpen(false);

  function handleLogout() {
    logout();
    closeMenu();
    router.push("/");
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

  // Escape closes; Tab stays inside the menu while it's open
  useEffect(() => {
    if (!isMenuOpen) return;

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

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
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
                  className={plainLink}
                >
                  <Icon />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex min-w-40 justify-end">
          {isReady && (
            <AuthActions
              variant="desktop"
              isLoggedIn={isLoggedIn}
              current={current}
              onLogout={handleLogout}
              onNavigate={closeMenu}
            />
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
        className={`inline-flex size-11 items-center justify-center rounded-md lg:hidden ${focusRing}`}
      >
        <MenuIcon />
      </button>

      {/* ---------- Menu panel ---------- */}
      <div hidden={!isMenuOpen} className="lg:hidden">
        <div
          aria-hidden="true"
          onClick={closeMenu}
          className="fixed inset-0 z-40 bg-black/30"
        />

        <div
          id="mobile-menu"
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="absolute top-full right-0 z-50 w-64 max-w-[calc(100vw-2rem)] rounded-b-md bg-white p-4 shadow-xl"
        >
          <div className="flex justify-end">
            <button
              ref={closeButtonRef}
              type="button"
              aria-label="Close menu"
              onClick={closeMenu}
              className={`inline-flex size-11 items-center justify-center rounded-md ${focusRing}`}
            >
              <CloseIcon />
            </button>
          </div>

          <nav aria-label="Mobile">
            <ul className="flex flex-col gap-1">
              {visibleItems.map(({ href, label, Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={current(href)}
                    onClick={closeMenu}
                    className={`${plainLink} w-full`}
                  >
                    <Icon />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <hr className="my-3 border-primary" />

          {isReady && (
            <AuthActions
              variant="mobile"
              isLoggedIn={isLoggedIn}
              current={current}
              onLogout={handleLogout}
              onNavigate={closeMenu}
            />
          )}
        </div>
      </div>
    </>
  );
}

type AuthActionsProps = {
  variant: "desktop" | "mobile";
  isLoggedIn: boolean;
  current: (href: string) => "page" | undefined;
  onLogout: () => void;
  onNavigate: () => void;
};

function AuthActions({
  variant,
  isLoggedIn,
  current,
  onLogout,
  onNavigate,
}: AuthActionsProps) {
  const isDesktop = variant === "desktop";

  if (isLoggedIn) {
    return (
      <button
        type="button"
        onClick={onLogout}
        className={isDesktop ? primaryButton : `${plainLink} w-full`}
      >
        <LogoutIcon />
        Log out
      </button>
    );
  }

  return (
    <ul
      className={isDesktop ? "flex items-center gap-3" : "flex flex-col gap-1"}
    >
      <li>
        <Link
          href="/register"
          aria-current={current("/register")}
          onClick={onNavigate}
          className={isDesktop ? buttonStyles("ghost") : `${plainLink} w-full`}
        >
          <RegisterIcon />
          Register
        </Link>
      </li>
      <li>
        <Link
          href="/login"
          aria-current={current("/login")}
          onClick={onNavigate}
          className={isDesktop ? primaryButton : `${plainLink} w-full`}
        >
          <LoginIcon />
          Log in
        </Link>
      </li>
    </ul>
  );
}
