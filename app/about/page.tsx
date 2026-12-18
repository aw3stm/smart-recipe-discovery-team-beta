import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { buttonStyles } from "@/components/ui/Button";
import SearchIcon from "@/components/icons/SearchIcon";
import LeafIcon from "@/components/icons/LeafIcon";
import PhoneIcon from "@/components/icons/PhoneIcon";
import PotIcon from "@/components/icons/PotIcon";

export const metadata: Metadata = {
  title: "About | FlavorCraft",
  description:
    "Learn how FlavorCraft Labs simplifies recipe discovery, reduces food waste and makes everyday cooking more enjoyable.",
};

function About() {
  return (
    <div className="flex flex-col gap-8 text-pretty [&_h1]:mb-4 [&_h2]:mb-2">
      <Link href="/" className={`${buttonStyles("ghost", "sm")} w-fit`}>
        <span aria-hidden="true">&lt;</span>
        Back to recipes
      </Link>
      <section>
        <h1>FlavorCraft Labs</h1>
        <p className="mb-4">
          FlavorCraft Labs is an early-stage culinary technology startup on a
          mission to eliminate &quot;recipe fatigue&quot; and food waste for
          home cooks. Traditional recipe platforms are bloated with long
          backstories, intrusive ads, poor mobile navigation, and weak search
          filtering.
        </p>

        <div className="relative h-62 w-full overflow-hidden rounded-lg">
          <Image
            src="/images/about-banner.webp"
            alt=""
            fill
            className="object-cover"
            sizes="100vw"
            loading="eager"
            fetchPriority="high"
            quality={60}
          />
        </div>
      </section>

      <section>
        <h2>Who We Are</h2>
        <p>
          At FlavorCraft Labs, we believe that cooking should be inspiring,
          enjoyable and accessible to everyone. We are a culinary technology
          startup dedicated to transforming the way home cooks discover recipes,
          use ingredients and plan their everyday meals.
        </p>

        <p>
          By combining technology with a passion for food, we aim to make
          everyday cooking simpler, smarter and more sustainable.
        </p>
      </section>

      <section>
        <h2>What Makes Us Different</h2>

        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <li className="flex flex-col gap-2 rounded-lg bg-foreground p-4 shadow-md">
            <div className="flex h-8 items-center">
              <SearchIcon className="size-8" />
            </div>
            <h3 className="text-base">Smarter recipe discovery</h3>
            <p>
              Find relevant recipes without spending unnecessary time searching.
            </p>
          </li>

          <li className="flex flex-col gap-2 rounded-lg bg-foreground p-4 shadow-md">
            <div className="flex h-8 items-center">
              <LeafIcon className="size-8" />
            </div>
            <h3 className="text-base">Less food waste</h3>
            <p>
              Make the most of the ingredients you already have in your kitchen.
            </p>
          </li>

          <li className="flex flex-col gap-2 rounded-lg bg-foreground p-4 shadow-md">
            <div className="flex h-8 items-center">
              <PhoneIcon className="size-8" />
            </div>
            <h3 className="text-base">Designed for everyday life</h3>
            <p>Enjoy a simple, intuitive experience across all your devices.</p>
          </li>

          <li className="flex flex-col gap-2 rounded-lg bg-foreground p-4 shadow-md">
            <div className="flex h-8 items-center">
              <PotIcon className="size-8" />
            </div>
            <h3 className="text-base">Fewer distractions</h3>
            <p>
              Focus on what matters most: preparing and enjoying delicious food.
            </p>
          </li>
        </ul>
      </section>

      <section>
        <h2>Our Mission</h2>
        <p>
          Our mission is to eliminate recipe fatigue and reduce food waste by
          making it easier to discover meals that fit your lifestyle,
          preferences and available ingredients. We believe that finding your
          next meal should take minutes, not hours. No unnecessary distractions,
          endless scrolling or complicated navigation. Just inspiration when you
          need it.
        </p>
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2>Your Next Favourite Meal Starts Here</h2>
          <p>
            Discover new flavours, make the most of your ingredients and bring
            the joy back into everyday cooking.
          </p>
        </div>

        <Link
          href="/"
          className={`${buttonStyles("primary", "md")} mb-8 w-fit`}
        >
          Explore recipes
        </Link>
      </section>
    </div>
  );
}

export default About;
