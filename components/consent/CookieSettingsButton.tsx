"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import CookiePreferences from "./CookiePreferences";

export default function CookieSettingsButton() {
  const [showPreferences, setShowPreferences] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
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
