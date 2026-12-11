import type { Metadata } from "next";
import Link from "next/link";
import { buttonStyles } from "@/components/ui/Button";
import ChevronLeftIcon from "@/components/icons/ChevronLeftIcon";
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
      {/* Pulled left by the link padding plus the chevron's inner space,
          so the arrow lines up with the heading as in the design. */}
      <Link href="/" className={`${buttonStyles("ghost", "sm")} -ml-3.5`}>
        <ChevronLeftIcon />
        Back to recipes
      </Link>

      <section aria-labelledby="contact-heading" className="mt-lg md:mt-11">
        <h1 id="contact-heading">Let&apos;s talk!</h1>

        <p className="mt-sm text-small md:text-body">
          Have a question, a suggestion or something you&apos;d like to share?
          We&apos;d love to hear from you!
          <br />
          At FlavorCraft Labs, we&apos;re always looking for ways to make
          everyday cooking simpler, smarter and more enjoyable. Whether you need
          help, have feedback or want to share an idea, we&apos;re here to
          listen.
        </p>

        <p className="mt-lg text-small md:text-body">
          Together, we can create a better cooking experience.
        </p>
      </section>

      {/* Top-aligned with a fixed offset instead of centred, so the topics sit
          where the design centres them but don't move when the form grows
          (validation errors or the success alert). */}
      <div className="mt-lg flex flex-col gap-xl md:mt-xl md:flex-row md:items-start md:justify-center">
        <div className="md:mt-19.5">
          <SupportTopics />
        </div>

        <div className="w-full max-w-94 rounded-lg bg-foreground px-md py-lg shadow-md">
          <section aria-labelledby="contact-form-heading">
            <h2 id="contact-form-heading" className="mb-md">
              Send us a message
            </h2>
            <ContactForm />
          </section>
        </div>
      </div>
    </>
  );
}
