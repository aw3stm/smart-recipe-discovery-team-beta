"use client";

import { useEffect } from "react";
import Clarity from "@microsoft/clarity";

let initialized = false;

type ClarityAnalyticsProps = {
  hasConsent: boolean;
};

export default function ClarityAnalytics({
  hasConsent,
}: ClarityAnalyticsProps) {
  useEffect(() => {
    const projectId = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID;

    if (!projectId) return;

    if (hasConsent) {
      if (!initialized) {
        Clarity.init(projectId);
        initialized = true;
      }

      Clarity.consentV2({
        ad_Storage: "denied",
        analytics_Storage: "granted",
      });
    } else if (initialized) {
      Clarity.consentV2({
        ad_Storage: "denied",
        analytics_Storage: "denied",
      });
    }
  }, [hasConsent]);

  return null;
}
