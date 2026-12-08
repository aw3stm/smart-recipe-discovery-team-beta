"use client";

import { useState } from "react";
import type { ChangeEvent, SubmitEvent } from "react";
import Input from "@/components/ui/form/Input";
import { Button } from "@/components/ui/Button";

function ContactForm() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
  }

  return (
    <form noValidate className="flex flex-col gap-2" onSubmit={handleSubmit}>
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
      />

      <Input
        id="contact-subject"
        type="text"
        name="subject"
        label="Subject"
        required
        value={formData.subject}
        onChange={handleChange}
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
          className="rounded-[5px] bg-white p-2 inset-shadow-[0_2px_4px_rgba(0,0,0,0.20)] md:p-4"
        />
      </div>

      <Button type="submit" variant="primary" size="md" className="mt-4">
        Send message
      </Button>
    </form>
  );
}

export default ContactForm;
