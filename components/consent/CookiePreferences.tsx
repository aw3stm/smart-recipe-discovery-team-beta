"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useConsent } from "./ConsentProvider";

type ToggleSwitchProps = {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
};

function ToggleSwitch({
  label,
  description,
  checked,
  disabled = false,
  onChange,
}: ToggleSwitchProps) {
  const id = useId();

  return (
    <div className="py-3">
      <label
        htmlFor={id}
        className="flex min-h-11 items-center justify-between gap-4"
      >
        <span className="font-semibold">{label}</span>

        <span className="relative inline-flex shrink-0">
          <input
            id={id}
            type="checkbox"
            role="switch"
            checked={checked}
            disabled={disabled}
            aria-describedby={`${id}-description`}
            onChange={(event) => onChange?.(event.target.checked)}
            className="peer sr-only"
          />

          <span
            aria-hidden="true"
            className="relative h-5 w-10 rounded-full bg-neutral-500 transition-colors peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-primary peer-disabled:cursor-not-allowed after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5 motion-reduce:transition-none motion-reduce:after:transition-none"
          />
        </span>
      </label>

      <p id={`${id}-description`} className="text-sm leading-5">
        {description}
      </p>
    </div>
  );
}

type CookiePreferencesProps = {
  onClose: () => void;
};

export default function CookiePreferences({ onClose }: CookiePreferencesProps) {
  const { preferences, savePreferences, storageError } = useConsent();

  const [analytics, setAnalytics] = useState(preferences.analytics);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;

      dialog.showModal();
    }

    return () => {
      dialog?.close();
    };
  }, []);

  function handleClose() {
    dialogRef.current?.close();
    previousFocusRef.current?.focus();
    onClose();
  }

  function handleSave() {
    const saved = savePreferences({
      necessary: true,
      functional: false,
      analytics,
      marketing: false,
    });

    if (saved) {
      handleClose();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cookie-preferences-title"
      aria-describedby="cookie-preferences-description"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-[390px] overflow-y-auto rounded-lg border border-neutral-500 bg-foreground p-6 text-text shadow-[0_4px_4px_rgba(0,0,0,0.25)] backdrop:bg-black/40 md:max-w-[469px]"
    >
      <h2 id="cookie-preferences-title" className="mb-4 text-2xl font-semibold">
        Cookie preferences
      </h2>

      <p
        id="cookie-preferences-description"
        className="mb-6 text-base leading-6"
      >
        We use different types of cookies. Please select which optional cookies
        you allow.
      </p>

      <div className="divide-y divide-primary">
        <ToggleSwitch
          label="Strictly necessary cookies"
          description="Required for the website to function correctly"
          checked={true}
          disabled
        />

        <ToggleSwitch
          label="Functional cookies"
          description="Not currently used."
          checked={false}
          disabled
        />

        <ToggleSwitch
          label="Analytic cookies"
          description="Help us understand how visitors use our website"
          checked={analytics}
          onChange={setAnalytics}
        />

        <ToggleSwitch
          label="Marketing cookies"
          description="Not currently used."
          checked={false}
          disabled
        />
      </div>

      {storageError && (
        <p role="alert" className="mt-4 text-sm">
          Your preferences could not be saved. Please try again.
        </p>
      )}

      <Button variant="primary" onClick={handleSave} className="mt-6 w-full">
        Save preferences
      </Button>

      <Button variant="ghost" onClick={handleClose} className="mt-2 w-full">
        Cancel
      </Button>
    </dialog>
  );
}
