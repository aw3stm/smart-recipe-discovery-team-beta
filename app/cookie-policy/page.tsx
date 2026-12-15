import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cookie Policy | FlavorCraft",
  description: "Learn how FlavorCraft uses cookies and Microsoft Clarity.",
};

export default function CookiePolicyPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-8 py-8 text-text">
      <h1 className="text-3xl font-bold md:text-4xl">Cookie Policy</h1>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">What are cookies?</h2>
        <p>
          Cookies are small text files stored in your browser. Websites may also
          use local storage to remember your preferences.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">Strictly necessary storage</h2>
        <p>
          We use browser storage to remember your cookie preferences and support
          essential website functionality.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">Analytics cookies</h2>
        <p>
          FlavorCraft uses Microsoft Clarity to understand how visitors interact
          with our website and identify opportunities to improve the user
          experience.
        </p>
        <p>
          Microsoft Clarity may collect information about page visits, clicks,
          scrolling and user interactions through heatmaps and session
          recordings.
        </p>
        <p>
          We only initialize Microsoft Clarity after you have given analytics
          consent.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">
          Functional and marketing cookies
        </h2>
        <p>
          FlavorCraft does not currently use optional functional or marketing
          cookies.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">Managing your consent</h2>
        <p>
          You can accept or reject optional cookies and change your preferences
          at any time using the Cookie Settings button in the website footer.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">
          Third-party privacy information
        </h2>
        <p>
          For more information about how Microsoft processes personal data,
          please read the{" "}
          <a
            href="https://privacy.microsoft.com/en-us/privacystatement"
            className="font-semibold underline"
          >
            Microsoft Privacy Statement
          </a>
          .
        </p>
      </section>
    </article>
  );
}
