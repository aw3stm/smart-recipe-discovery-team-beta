"use client";

import ClarityAnalytics from "@/components/analytics/ClarityAnalytics";
import { createContext, useContext, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

const CONSENT_STORAGE_KEY = "flavorcraft-consent";
const CONSENT_EVENT = "consent-changed";

type ConsentStatus = "pending" | "accepted" | "rejected";

type ConsentContextType = {
  consent: ConsentStatus;
  acceptConsent: () => void;
  rejectConsent: () => void;
};

const ConsentContext = createContext<ConsentContextType | null>(null);

let storageFailed = false;

function saveConsent(status: ConsentStatus): boolean {
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, status);
    storageFailed = false;
  } catch {
    storageFailed = true;
  }

  window.dispatchEvent(new Event(CONSENT_EVENT));

  return !storageFailed;
}

function getConsent(): ConsentStatus {
  if (storageFailed) {
    return "pending";
  }

  try {
    const storedConsent = localStorage.getItem(CONSENT_STORAGE_KEY);

    if (storedConsent === "accepted" || storedConsent === "rejected") {
      return storedConsent;
    }
  } catch {
    return "pending";
  }

  return "pending";
}

function getServerConsent(): ConsentStatus {
  return "pending";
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
  const consent = useSyncExternalStore(subscribe, getConsent, getServerConsent);

  function acceptConsent() {
    saveConsent("accepted");
  }

  function rejectConsent() {
    const wasAccepted = consent === "accepted";
    const saved = saveConsent("rejected");

    if (wasAccepted && saved) {
      window.location.reload();
    }
  }

  return (
    <ConsentContext.Provider value={{ consent, acceptConsent, rejectConsent }}>
      {children}
      <ClarityAnalytics hasConsent={consent === "accepted"} />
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
