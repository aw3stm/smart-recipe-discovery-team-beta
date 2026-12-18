import type { Metadata } from "next";
import ConsentProvider from "@/components/consent/ConsentProvider";
import { Inter, Montserrat } from "next/font/google";
import "./globals.css";
import SkipLink from "@/components/layout/SkipLink";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import CookieConsent from "@/components/consent/CookieConsent";
import { AuthProvider } from "@/context/AuthContext";
import { FavoritesProvider } from "@/context/FavoritesContext";

export const metadata: Metadata = {
  title: "FlavorCraft",
  description: "Discover, explore and save your favourite recipes.",
};

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["600"],
  variable: "--font-montserrat",
  display: "swap",
});

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${montserrat.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <AuthProvider>
          <ConsentProvider>
            <FavoritesProvider>
              <SkipLink />
              <SiteHeader />
              <main
                id="main-content"
                tabIndex={-1}
                className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 focus:outline-none"
              >
                {children}
              </main>
              <SiteFooter />
            </FavoritesProvider>
            <CookieConsent />
          </ConsentProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
