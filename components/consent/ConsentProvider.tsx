"use client";

import ClarityAnalytics from "@/components/analytics/ClarityAnalytics";
import { createContext, useContext, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

const CONSENT_STORAGE_KEY = "flavorcraft-consent";
const CONSENT_EVENT = "consent-changed";
const CONSENT_REVOCATION_KEY = "flavorcraft-consent-revoked";
const CONSENT_CHANNEL = "flavorcraft-consent-channel";
const CONSENT_STORAGE_TEST_KEY = "flavorcraft-consent-storage-test";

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
let storageVerified = false;

// Analytics consent is only valid for the current page lifecycle.
let activeAnalyticsConsent = false;

// Verify that localStorage supports writing and removing values.
function isStorageWritable(): boolean {
  try {
    localStorage.setItem(CONSENT_STORAGE_TEST_KEY, "1");

    if (localStorage.getItem(CONSENT_STORAGE_TEST_KEY) !== "1") {
      return false;
    }

    localStorage.removeItem(CONSENT_STORAGE_TEST_KEY);

    return localStorage.getItem(CONSENT_STORAGE_TEST_KEY) === null;
  } catch {
    return false;
  }
}

// Check whether a previous storage failure revoked consent.
function hasRevocationCookie(): boolean {
  return document.cookie
    .split(";")
    .some((cookie) => cookie.trim() === `${CONSENT_REVOCATION_KEY}=1`);
}

// Notify other tabs even when localStorage writes fail.
function broadcastConsentChange() {
  if (typeof BroadcastChannel === "undefined") return;

  try {
    const channel = new BroadcastChannel(CONSENT_CHANNEL);

    try {
      channel.postMessage({
        storageFailed,
        analytics: activeAnalyticsConsent,
      });
    } finally {
      channel.close();
    }
  } catch {
    // BroadcastChannel may be unavailable in restricted browsers.
  }
}

function saveConsent(data: ConsentData): boolean {
  // Disable analytics until the new consent has been verified.
  activeAnalyticsConsent = false;

  try {
    const serializedConsent = JSON.stringify(data);

    localStorage.setItem(CONSENT_STORAGE_KEY, serializedConsent);

    if (localStorage.getItem(CONSENT_STORAGE_KEY) !== serializedConsent) {
      throw new Error("Consent could not be verified");
    }

    // Clear the revocation marker after successfully saving consent.
    document.cookie = `${CONSENT_REVOCATION_KEY}=; Max-Age=0; Path=/; SameSite=Lax`;

    storageFailed = hasRevocationCookie();
    storageVerified = !storageFailed;

    // Only an active choice on the current page can enable analytics.
    activeAnalyticsConsent =
      !storageFailed &&
      data.consent !== "rejected" &&
      data.preferences.analytics;
  } catch {
    storageFailed = true;
    storageVerified = false;
    activeAnalyticsConsent = false;

    // Prevent stale consent from being restored after a page refresh.
    try {
      document.cookie = `${CONSENT_REVOCATION_KEY}=1; Path=/; SameSite=Lax; Max-Age=31536000`;
    } catch {
      // Cookies may also be unavailable.
    }

    try {
      localStorage.removeItem(CONSENT_STORAGE_KEY);
    } catch {
      // Storage is unavailable.
    }
  }

  // Notify components in the current tab.
  window.dispatchEvent(new Event(CONSENT_EVENT));

  // Notify components in other open tabs.
  broadcastConsentChange();

  return !storageFailed;
}

function getConsent(): string {
  // Fail closed: analytics must remain disabled after a storage error.
  if (storageFailed) {
    return "storage-error";
  }

  if (!storageVerified) {
    return "";
  }

  try {
    if (hasRevocationCookie()) {
      return "storage-error";
    }

    const storedConsent = localStorage.getItem(CONSENT_STORAGE_KEY) ?? "";
    const data = parseConsent(storedConsent);

    // Require fresh analytics consent after a full page reload.
    if (data.preferences.analytics && !activeAnalyticsConsent) {
      return "";
    }

    return storedConsent;
  } catch {
    return "storage-error";
  }
}

// Default to no analytics consent during server-side rendering.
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
  let channel: BroadcastChannel | null = null;

  // Verify storage before restoring previously saved consent.
  storageVerified = isStorageWritable();

  if (!storageVerified) {
    storageFailed = true;
    activeAnalyticsConsent = false;
  }

  // Synchronize consent changes across open tabs.
  if (typeof BroadcastChannel !== "undefined") {
    try {
      channel = new BroadcastChannel(CONSENT_CHANNEL);

      channel.onmessage = (event) => {
        if (typeof event.data?.storageFailed !== "boolean") return;

        // Withdrawal applies across tabs, but acceptance remains page-specific.
        if (event.data.storageFailed || event.data.analytics !== true) {
          activeAnalyticsConsent = false;
        }

        storageFailed = event.data.storageFailed;
        storageVerified = !storageFailed && isStorageWritable();

        if (!storageVerified) {
          storageFailed = true;
          activeAnalyticsConsent = false;
        }

        callback();
      };
    } catch {
      // Fall back to storage and visibility events.
    }
  }

  // Prevent withdrawn consent from being reused in another open tab.
  function handleStorage(event: StorageEvent) {
    if (event.key === CONSENT_STORAGE_KEY || event.key === null) {
      const data = parseConsent(event.newValue ?? "");

      if (!data.preferences.analytics) {
        activeAnalyticsConsent = false;
      }
    }

    callback();
  }

  window.addEventListener(CONSENT_EVENT, callback);
  window.addEventListener("storage", handleStorage);
  window.addEventListener("focus", callback);
  document.addEventListener("visibilitychange", callback);

  callback();

  // Remove listeners and close the channel when unsubscribing.
  return () => {
    window.removeEventListener(CONSENT_EVENT, callback);
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener("focus", callback);
    document.removeEventListener("visibilitychange", callback);

    channel?.close();
  };
}

export default function ConsentProvider({ children }: { children: ReactNode }) {
  const storedConsent = useSyncExternalStore(
    subscribe,
    getConsent,
    getServerConsent,
  );

  const { consent, preferences } = parseConsent(storedConsent);

  // ClarityAnalytics handles the analytics lifecycle.
  function updateConsent(data: ConsentData): boolean {
    return saveConsent(data);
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
      <ClarityAnalytics
        hasConsent={preferences.analytics}
        storageError={storedConsent === "storage-error"}
      />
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
