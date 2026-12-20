import { describe, expect, it } from "vitest";
import type { Recipe } from "@/types/Recipe";
import { buildRecipeSchema } from "./recipe-schema";

const mockRecipe: Recipe = {
  id: "00000000-0000-4000-8000-000000000001",
  title: "Margherita Pizza",
  description: "A classic Italian pizza.",
  prepTime: 15,
  cookTime: 20,
  servings: 4,
  difficulty: "Easy",
  category: "Dinner",
  ingredients: [
    { name: "Flour", quantity: 250, unit: "g" },
    { name: "Mozzarella", quantity: 125, unit: "g" },
    { name: "Tomatoes", quantity: 2, unit: "" },
  ],
  instructions: [
    "Prepare the dough.",
    "Add the toppings.",
    "Bake until golden.",
  ],
  tags: ["Italian", "Vegetarian"],
  image: {
    url: "https://example.com/pizza.jpg",
    alt: "Margherita Pizza",
  },
  owner: {
    name: "test-user",
    email: "private@example.com",
    bio: null,
    avatar: { url: "", alt: "" },
    banner: { url: "", alt: "" },
  },
  comments: [],
  _count: {
    favorites: 0,
  },
  created: "2026-11-01T00:00:00Z",
  updated: "2026-11-01T00:00:00Z",
};

describe("buildRecipeSchema", () => {
  it.for([undefined, null, 42, false, {}, [], "", "   "])(
    "omits invalid or empty categories: %j",
    (category) => {
      const schema = buildRecipeSchema({
        ...mockRecipe,
        category,
      } as unknown as Recipe);
      expect(schema).not.toBeNull();
      expect(schema).not.toHaveProperty("recipeCategory");
    },
  );

  describe.each(["ingredients", "instructions"] as const)(
    "invalid %s",
    (field) => {
      it.each([undefined, null, 42, false, "invalid", {}, { length: 1 }])(
        "rejects malformed collections: %j",
        (value) => {
          expect(
            buildRecipeSchema({
              ...mockRecipe,
              [field]: value,
            } as unknown as Recipe),
          ).toBeNull();
        },
      );

      it("rejects an absent collection", () => {
        const recipe: Partial<Recipe> = { ...mockRecipe };
        delete recipe[field];
        expect(buildRecipeSchema(recipe as Recipe)).toBeNull();
      });
    },
  );

  it.each([
    null,
    undefined,
    42,
    "Flour",
    {},
    { name: "", quantity: 1, unit: "g" },
    { name: "   ", quantity: 1, unit: "g" },
    { name: 42, quantity: 1, unit: "g" },
    { name: "Flour", unit: "g" },
    { name: "Flour", quantity: "1", unit: "g" },
    { name: "Flour", quantity: NaN, unit: "g" },
    { name: "Flour", quantity: Infinity, unit: "g" },
    { name: "Flour", quantity: -Infinity, unit: "g" },
    { name: "Flour", quantity: 1 },
    { name: "Flour", quantity: 1, unit: null },
    { name: "Flour", quantity: 1, unit: 42 },
  ])("rejects invalid ingredient entries: %j", (ingredient) => {
    expect(
      buildRecipeSchema({
        ...mockRecipe,
        ingredients: [mockRecipe.ingredients[0], ingredient],
      } as unknown as Recipe),
    ).toBeNull();
  });

  it.for([undefined, null, 42, false, {}, [], "", "   "])(
    "rejects invalid instruction entries: %j",
    (instruction) => {
      expect(
        buildRecipeSchema({
          ...mockRecipe,
          instructions: ["Prepare dough.", instruction],
        } as unknown as Recipe),
      ).toBeNull();
    },
  );

  it("generates valid Recipe structured data from API fields", () => {
    expect(buildRecipeSchema(mockRecipe)).toEqual({
      "@context": "https://schema.org",
      "@type": "Recipe",
      name: "Margherita Pizza",
      image: ["https://example.com/pizza.jpg"],
      recipeIngredient: ["250 g Flour", "125 g Mozzarella", "2 Tomatoes"],
      recipeInstructions: [
        {
          "@type": "HowToStep",
          text: "Prepare the dough.",
        },
        {
          "@type": "HowToStep",
          text: "Add the toppings.",
        },
        {
          "@type": "HowToStep",
          text: "Bake until golden.",
        },
      ],
      prepTime: "PT15M",
      cookTime: "PT20M",
      recipeYield: "4",
      recipeCategory: "Dinner",
    });
  });

  it.each([
    [0, 0],
    [0, 20],
    [15, 0],
  ])(
    "preserves valid duration pairs: %s and %s minutes",
    (prepTime, cookTime) => {
      expect(
        buildRecipeSchema({
          ...mockRecipe,
          prepTime,
          cookTime,
        }),
      ).toMatchObject({
        prepTime: `PT${prepTime}M`,
        cookTime: `PT${cookTime}M`,
      });
    },
  );

  it.each([-1, NaN, Infinity, 1.5, Number.MAX_SAFE_INTEGER + 1])(
    "omits invalid duration values: %s",
    (minutes) => {
      const schema = buildRecipeSchema({
        ...mockRecipe,
        prepTime: minutes,
        cookTime: minutes,
      });

      expect(schema).not.toBeNull();
      expect(schema).not.toHaveProperty("prepTime");
      expect(schema).not.toHaveProperty("cookTime");
    },
  );

  it("omits missing duration values from API data", () => {
    const recipe = {
      ...mockRecipe,
      prepTime: undefined,
      cookTime: undefined,
    } as unknown as Recipe;

    const schema = buildRecipeSchema(recipe);

    expect(schema).not.toBeNull();
    expect(schema).not.toHaveProperty("prepTime");
    expect(schema).not.toHaveProperty("cookTime");
  });

  describe.each(["prepTime", "cookTime"] as const)("invalid %s", (field) => {
    it.each([
      undefined,
      null,
      "15",
      false,
      -1,
      NaN,
      Infinity,
      1.5,
      Number.MAX_SAFE_INTEGER + 1,
    ])("omits both durations when one is missing or invalid: %s", (minutes) => {
      const schema = buildRecipeSchema({
        ...mockRecipe,
        prepTime: 0,
        cookTime: 20,
        [field]: minutes,
      } as unknown as Recipe);

      expect(schema).not.toBeNull();
      expect(schema).not.toHaveProperty("prepTime");
      expect(schema).not.toHaveProperty("cookTime");
    });
  });

  it.each([undefined, null, 42, false, {}, [], "", "   "])(
    "returns null when the recipe title is missing or invalid: %j",
    (title) => {
      expect(
        buildRecipeSchema({ ...mockRecipe, title } as unknown as Recipe),
      ).toBeNull();
    },
  );

  it("returns null when the title property is absent", () => {
    const recipe: Partial<Recipe> = { ...mockRecipe };
    delete recipe.title;

    expect(buildRecipeSchema(recipe as Recipe)).toBeNull();
  });

  it("trims a valid recipe title", () => {
    expect(
      buildRecipeSchema({ ...mockRecipe, title: "  Pizza  " }),
    ).toHaveProperty("name", "Pizza");
  });

  it("omits keywords from API tags while preserving the recipe category", () => {
    const schema = buildRecipeSchema(mockRecipe);

    expect(schema).not.toHaveProperty("keywords");
    expect(schema).toHaveProperty("recipeCategory", "Dinner");
  });

  it.each([
    "",
    " ",
    "invalid-url",
    "/images/fallback-image.webp",
    "javascript:alert(1)",
    "data:image/png;base64,abc",
    "ftp://example.com/pizza.jpg",
  ])("rejects invalid or unsupported image URLs: %s", (url) => {
    expect(
      buildRecipeSchema({
        ...mockRecipe,
        image: { url, alt: "Pizza" },
      }),
    ).toBeNull();
  });

  it("omits unavailable optional metadata", () => {
    const schema = buildRecipeSchema({
      ...mockRecipe,
      servings: 0,
      category: "",
      tags: [],
    });

    expect(schema).not.toBeNull();
    expect(schema).not.toHaveProperty("recipeYield");
    expect(schema).not.toHaveProperty("recipeCategory");
    expect(schema).not.toHaveProperty("keywords");
  });

  it("does not fabricate ratings or nutritional information", () => {
    const schema = buildRecipeSchema(mockRecipe);

    expect(schema).not.toHaveProperty("aggregateRating");
    expect(schema).not.toHaveProperty("review");
    expect(schema).not.toHaveProperty("nutrition");
  });

  it("does not expose private owner information", () => {
    const schema = buildRecipeSchema(mockRecipe);
    const serialised = JSON.stringify(schema);

    expect(schema).not.toHaveProperty("owner");
    expect(serialised).not.toContain(mockRecipe.owner.email);
  });

  it("preserves the original recipe data", () => {
    const recipe = structuredClone(mockRecipe);
    const original = structuredClone(recipe);

    buildRecipeSchema(recipe);

    expect(recipe).toEqual(original);
  });
});
