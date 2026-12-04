"use client";

import ClarityAnalytics from "@/components/analytics/ClarityAnalytics";
import { createContext, useContext, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

const CONSENT_STORAGE_KEY = "flavorcraft-consent";
const CONSENT_EVENT = "consent-changed";

type ConsentStatus = "pending" | "accepted" | "rejected" | "custom";

export type CookiePreferences = {
  necessary: true;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
};

const DEFAULT_PREFERENCES: CookiePreferences = {
  necessary: true,
  functional: false,
  analytics: false,
  marketing: false,
};

const ACCEPTED_PREFERENCES: CookiePreferences = {
  necessary: true,
  functional: false,
  analytics: true,
  marketing: false,
};

type ConsentData = {
  consent: ConsentStatus;
  preferences: CookiePreferences;
};

type ConsentContextType = ConsentData & {
  acceptConsent: () => void;
  rejectConsent: () => void;
  savePreferences: (preferences: CookiePreferences) => boolean;
  storageError: boolean;
};

const ConsentContext = createContext<ConsentContextType | null>(null);

const DEFAULT_CONSENT: ConsentData = {
  consent: "pending",
  preferences: DEFAULT_PREFERENCES,
};

let storageFailed = false;

function saveConsent(data: ConsentData): boolean {
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(data));
    storageFailed = false;
  } catch {
    storageFailed = true;

    try {
      localStorage.removeItem(CONSENT_STORAGE_KEY);
    } catch {
      // Storage is unavailable.
    }
  }

  window.dispatchEvent(new Event(CONSENT_EVENT));

  return !storageFailed;
}

function getConsent(): string {
  if (storageFailed) {
    return "storage-error";
  }

  try {
    return localStorage.getItem(CONSENT_STORAGE_KEY) ?? "";
  } catch {
    return "storage-error";
  }
}

function getServerConsent(): string {
  return "";
}

function parseConsent(storedConsent: string): ConsentData {
  try {
    const data = JSON.parse(storedConsent);

    if (
      data &&
      ["accepted", "rejected", "custom"].includes(data.consent) &&
      data.preferences?.necessary === true &&
      typeof data.preferences.functional === "boolean" &&
      typeof data.preferences.analytics === "boolean" &&
      typeof data.preferences.marketing === "boolean"
    ) {
      return {
        consent: data.consent,
        preferences: {
          necessary: true,
          functional: false,
          analytics:
            data.consent !== "rejected" && data.preferences.analytics === true,
          marketing: false,
        },
      };
    }
  } catch {
    return DEFAULT_CONSENT;
  }

  return DEFAULT_CONSENT;
}

function subscribe(callback: () => void) {
  window.addEventListener(CONSENT_EVENT, callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener(CONSENT_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export default function ConsentProvider({ children }: { children: ReactNode }) {
  const storedConsent = useSyncExternalStore(
    subscribe,
    getConsent,
    getServerConsent,
  );

  const { consent, preferences } = parseConsent(storedConsent);

  function updateConsent(data: ConsentData): boolean {
    const hadAnalyticsConsent = preferences.analytics;
    const saved = saveConsent(data);

    if (hadAnalyticsConsent && !data.preferences.analytics && saved) {
      window.location.reload();
    }

    return saved;
  }

  function acceptConsent() {
    updateConsent({
      consent: "accepted",
      preferences: ACCEPTED_PREFERENCES,
    });
  }

  function rejectConsent() {
    updateConsent({
      consent: "rejected",
      preferences: DEFAULT_PREFERENCES,
    });
  }

  function savePreferences(selectedPreferences: CookiePreferences): boolean {
    return updateConsent({
      consent: "custom",
      preferences: {
        necessary: true,
        functional: false,
        analytics: selectedPreferences.analytics,
        marketing: false,
      },
    });
  }

  return (
    <ConsentContext.Provider
      value={{
        consent,
        preferences,
        acceptConsent,
        rejectConsent,
        savePreferences,
        storageError: storedConsent === "storage-error",
      }}
    >
      {children}
      <ClarityAnalytics hasConsent={preferences.analytics} />
    </ConsentContext.Provider>
  );
}

export function useConsent() {
  const context = useContext(ConsentContext);

  if (!context) {
    throw new Error("useConsent must be used within a ConsentProvider");
  }

  return context;
}
