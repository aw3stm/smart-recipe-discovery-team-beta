"use client";

import { useEffect } from "react";
import Clarity from "@microsoft/clarity";

let initialized = false;

type ClarityAnalyticsProps = {
  hasConsent: boolean;
  storageError?: boolean;
};

export default function ClarityAnalytics({
  hasConsent,
  storageError = false,
}: ClarityAnalyticsProps) {
  useEffect(() => {
    const projectId = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID;

    if (!projectId) return;

    // Only initialize analytics when consent is granted.
    if (hasConsent && !storageError) {
      if (!initialized) {
        Clarity.init(projectId);
        initialized = true;
      }

      Clarity.consentV2({
        ad_Storage: "denied",
        analytics_Storage: "granted",
      });

      return;
    }

    // Withdraw consent in every tab where Clarity was initialized.
    if (initialized) {
      Clarity.consentV2({
        ad_Storage: "denied",
        analytics_Storage: "denied",
      });

      // Avoid restoring stale consent after a storage failure.
      if (!storageError) {
        window.location.reload();
      }
    }
  }, [hasConsent, storageError]);

  return null;
}
