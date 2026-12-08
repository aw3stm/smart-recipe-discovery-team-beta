import type { Metadata } from "next";
import Link from "next/link";
import { buttonStyles } from "@/components/ui/Button";
import ChevronLeftIcon from "@/components/icons/ChevronLeftIcon";
import FormContainer from "@/components/ui/form/FormContainer";
import ContactForm from "@/components/contact/ContactForm";
import SupportTopics from "@/components/contact/SupportTopics";

export const metadata: Metadata = {
  title: "Contact | FlavorCraft",
  description:
    "Questions, feedback or ideas? Send the FlavorCraft team a message.",
};

export default function ContactPage() {
  return (
    <>
      <Link href="/" className={buttonStyles("ghost", "sm")}>
        <ChevronLeftIcon />
        Back to recipes
      </Link>

      <section aria-labelledby="contact-heading" className="mt-sm max-w-3xl">
        <h1 id="contact-heading">Let&apos;s talk!</h1>

        <p className="mt-sm">
          Have a question, a suggestion or something you&apos;d like to share?
          We&apos;d love to hear from you! At FlavorCraft Labs, we&apos;re
          always looking for ways to make everyday cooking simpler, smarter and
          more enjoyable. Whether you need help, have feedback or want to share
          an idea, we&apos;re here to listen.
        </p>

        <p className="mt-md">
          Together, we can create a better cooking experience.
        </p>
      </section>

      <div className="mt-2xl flex flex-col gap-xl md:flex-row md:items-center md:justify-center">
        <SupportTopics />

        <FormContainer>
          <section aria-labelledby="contact-form-heading">
            <h2 id="contact-form-heading" className="mb-md">
              Send us a message
            </h2>
            <ContactForm />
          </section>
        </FormContainer>
      </div>
    </>
  );
}
