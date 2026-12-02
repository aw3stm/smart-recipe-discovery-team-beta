"use client";

import { useState } from "react";
import CookieBanner from "./CookieBanner";
import CookiePreferences from "./CookiePreferences";

export default function CookieConsent() {
  const [showPreferences, setShowPreferences] = useState(false);

  return (
    <>
      {!showPreferences && (
        <CookieBanner onOpenPreferences={() => setShowPreferences(true)} />
      )}

      {showPreferences && (
        <CookiePreferences onClose={() => setShowPreferences(false)} />
      )}
    </>
  );
}
