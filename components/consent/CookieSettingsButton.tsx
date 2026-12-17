"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import CookiePreferences from "./CookiePreferences";

export default function CookieSettingsButton() {
  const [showPreferences, setShowPreferences] = useState(false);

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        className="min-h-11"
        onClick={() => setShowPreferences(true)}
      >
        Cookie Settings
      </Button>

      {showPreferences && (
        <CookiePreferences onClose={() => setShowPreferences(false)} />
      )}
    </>
  );
}
