"use client";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { useConsent } from "./ConsentProvider";

type CookieBannerProps = {
  onOpenPreferences: () => void;
};

export default function CookieBanner({ onOpenPreferences }: CookieBannerProps) {
  const { consent, acceptConsent, rejectConsent, storageError } = useConsent();

  if (consent !== "pending") {
    return null;
  }

  return (
    <section
      aria-labelledby="cookie-banner-title"
      className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[90dvh] w-full max-w-344 overflow-y-auto rounded-lg border border-text bg-foreground p-6 text-text shadow-[0_4px_4px_rgba(0,0,0,0.25)]"
    >
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[45fr_55fr] lg:items-center lg:gap-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col items-center gap-4 lg:flex-row">
            <span aria-hidden="true" className="text-5xl">
              🍪
            </span>

            <h2 id="cookie-banner-title" className="text-2xl font-semibold">
              We use cookies
            </h2>
          </div>

          <p className="text-base leading-6">
            We use cookies to make our website work. With your permission, we
            use Microsoft Clarity to analyse website usage and record
            interactions such as clicks and scrolling. Analytics consent must be
            renewed after a full page reload. Learn more in our{" "}
            <Link href="/cookie-policy" className="font-semibold underline">
              Cookie Policy
            </Link>
            .
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Button
            variant="secondary"
            onClick={acceptConsent}
            className="w-full"
          >
            Accept all
          </Button>

          <Button
            variant="secondary"
            onClick={rejectConsent}
            className="w-full"
          >
            Reject all
          </Button>

          <Button
            variant="secondary"
            onClick={onOpenPreferences}
            className="w-full md:col-span-2"
          >
            Cookie Settings
          </Button>
        </div>

        {storageError && (
          <p role="alert" className="text-sm lg:col-span-2">
            Your cookie preferences could not be saved. Please try again.
          </p>
        )}
      </div>
    </section>
  );
}
