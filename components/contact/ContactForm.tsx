"use client";

import { useState, useSyncExternalStore } from "react";
import type { ChangeEvent, SubmitEvent } from "react";
import Alert from "@/components/ui/Alert";
import Input from "@/components/ui/form/Input";
import { Button } from "@/components/ui/Button";

const emptyForm = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

type ContactFormData = typeof emptyForm;

function validate(formData: ContactFormData): ContactFormData {
  const errors = { ...emptyForm };

  if (formData.name.trim() === "") {
    errors.name = "Please enter your name";
  }

  if (formData.email.trim() === "") {
    errors.email = "Please enter your email";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
    errors.email = "Please enter a valid email address";
  }

  if (formData.subject.trim() === "") {
    errors.subject = "Please enter a subject";
  }

  if (formData.message.trim() === "") {
    errors.message = "Please write a message";
  }

  return errors;
}

function subscribeToNothing() {
  return () => {};
}

function ContactForm() {
  const [formData, setFormData] = useState<ContactFormData>(emptyForm);
  const [errors, setErrors] = useState<ContactFormData>(emptyForm);
  const [isSent, setIsSent] = useState(false);
  const isReady = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));

    setIsSent(false);
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const newErrors = validate(formData);
    setErrors(newErrors);

    if (Object.values(newErrors).some((error) => error !== "")) return;

    setFormData(emptyForm);
    setIsSent(true);
  }

  return (
    <form
      method="post"
      noValidate
      className="flex flex-col gap-2 [&_input]:p-2 [&_label]:font-semibold"
      onSubmit={handleSubmit}
    >
      <noscript>
        <p className="rounded-[5px] bg-error-bg p-2 text-small text-error-text">
          JavaScript is required to send a message.
        </p>
      </noscript>

      <fieldset
        disabled={!isReady}
        className="flex min-w-0 flex-col gap-2 disabled:opacity-50"
      >
        <Input
          id="contact-name"
          type="text"
          name="name"
          label="Full Name"
          placeholder="Name_Nameson"
          required
          autoComplete="name"
          value={formData.name}
          onChange={handleChange}
          error={errors.name}
        />

        <Input
          id="contact-email"
          type="email"
          name="email"
          label="Email"
          placeholder="example@email.com"
          required
          autoComplete="email"
          value={formData.email}
          onChange={handleChange}
          error={errors.email}
        />

        <Input
          id="contact-subject"
          type="text"
          name="subject"
          label="Subject"
          required
          value={formData.subject}
          onChange={handleChange}
          error={errors.subject}
        />

        <div className="flex flex-col gap-2">
          <label htmlFor="contact-message">Your message</label>

          <textarea
            id="contact-message"
            name="message"
            required
            rows={3}
            value={formData.message}
            onChange={handleChange}
            aria-invalid={!!errors.message}
            aria-describedby={
              errors.message ? "contact-message-error" : undefined
            }
            className="rounded-[5px] bg-white p-2 inset-shadow-[0_2px_4px_rgba(0,0,0,0.20)]"
          />

          {errors.message && (
            <p id="contact-message-error" className="text-small text-error">
              {errors.message}
            </p>
          )}
        </div>

        {isSent && (
          <Alert
            variant="success"
            message="Thanks for your message! We'll get back to you soon."
          />
        )}

        <Button
          type="submit"
          variant="primary"
          size="sm"
          className="mt-18 py-2!"
          disabled={!isReady}
        >
          Send message
        </Button>
      </fieldset>
    </form>
  );
}

export default ContactForm;
