import Link from "next/link";

export default function RecipeNotFound() {
  return (
    <section aria-labelledby="not-found-heading" className="space-y-4 py-12">
      <h1 id="not-found-heading">Recipe not found</h1>

      <p>The requested recipe does not exist or may have been removed.</p>

      <Link
        href="/"
        className="inline-block rounded-sm underline focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        Back to recipes
      </Link>
    </section>
  );
}
