import { describe, it, expect, vi, afterEach } from "vitest";
import { getAllRecipes, getSingularRecipe, RecipeNotFoundError } from "./api";

const BASE_API = "https://v2.api.noroff.dev/recipe-book/recipes";

const BROKEN_IMGUR_URL = "https://imgur.com/a/R9eX4nV";
const FIXED_IMGUR_URL = "https://i.imgur.com/Z3B9xzn.png";

const VALID_RECIPE_ID = "00000000-0000-4000-8000-000000000001";

const mockRecipe = {
  id: VALID_RECIPE_ID,
  title: "Margherita Pizza",
};

const recipeWithValidImage = {
  ...mockRecipe,
  image: {
    url: "https://images.unsplash.com/photo-123",
    alt: "Margherita Pizza",
  },
};

const recipeWithBrokenImage = {
  ...mockRecipe,
  image: {
    url: BROKEN_IMGUR_URL,
    alt: "Tomato",
  },
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Recipe API service", () => {
  it("returns an array of recipes", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: [mockRecipe] }),
    });

    vi.stubGlobal("fetch", mockFetch);

    const result = await getAllRecipes();

    expect(mockFetch).toHaveBeenCalledWith(BASE_API);
    expect(result).toEqual([mockRecipe]);
  });

  it("returns a single recipe by ID", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: mockRecipe }),
    });

    vi.stubGlobal("fetch", mockFetch);

    const result = await getSingularRecipe(VALID_RECIPE_ID);

    expect(mockFetch).toHaveBeenCalledWith(`${BASE_API}/${VALID_RECIPE_ID}`);
    expect(result).toEqual(mockRecipe);
  });

  it("throws an error when fetching recipes fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
      }),
    );

    await expect(getAllRecipes()).rejects.toThrow(
      "Failed to fetch recipes: 500",
    );
  });

  it("throws RecipeNotFoundError when a recipe does not exist", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
    });

    vi.stubGlobal("fetch", mockFetch);

    await expect(getSingularRecipe(VALID_RECIPE_ID)).rejects.toBeInstanceOf(
      RecipeNotFoundError,
    );

    expect(mockFetch).toHaveBeenCalledWith(`${BASE_API}/${VALID_RECIPE_ID}`);
  });

  it.each([
    "invalid-id",
    "",
    "123",
    "../recipes",
    "00000000-0000-4000-8000-00000000000z",
  ])("rejects malformed recipe ID %j without fetching", async (id) => {
    const mockFetch = vi.fn();

    vi.stubGlobal("fetch", mockFetch);

    await expect(getSingularRecipe(id)).rejects.toBeInstanceOf(
      RecipeNotFoundError,
    );

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("corrects the broken Imgur URL in the recipe feed", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ data: [recipeWithBrokenImage] }),
      }),
    );

    const result = await getAllRecipes();

    expect(result[0]).toEqual({
      ...recipeWithBrokenImage,
      image: {
        ...recipeWithBrokenImage.image,
        url: FIXED_IMGUR_URL,
      },
    });

    expect(recipeWithBrokenImage.image.url).toBe(BROKEN_IMGUR_URL);
  });

  it.each([400, 429, 500, 503])(
    "preserves HTTP %i as an API error",
    async (status) => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: false,
          status,
        }),
      );

      const request = getSingularRecipe(VALID_RECIPE_ID);

      await expect(request).rejects.toThrow(
        `Failed to fetch recipe ${VALID_RECIPE_ID}: ${status}`,
      );

      await expect(request).rejects.not.toBeInstanceOf(RecipeNotFoundError);
    },
  );

  it("propagates network errors without treating them as missing recipes", async () => {
    const networkError = new TypeError("Failed to fetch");

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(networkError));

    await expect(getSingularRecipe(VALID_RECIPE_ID)).rejects.toBe(networkError);
  });

  it("corrects the broken Imgur URL in a single recipe", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ data: recipeWithBrokenImage }),
      }),
    );

    const result = await getSingularRecipe(VALID_RECIPE_ID);

    expect(result.image.url).toBe(FIXED_IMGUR_URL);
    expect(result.image.alt).toBe("Tomato");
  });

  it("preserves recipes with missing and valid images alongside corrected recipes", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          data: [mockRecipe, recipeWithValidImage, recipeWithBrokenImage],
        }),
      }),
    );

    const result = await getAllRecipes();

    expect(result).toHaveLength(3);
    expect(result[0]).toEqual(mockRecipe);
    expect(result[1]).toEqual(recipeWithValidImage);
    expect(result[2]).toEqual({
      ...recipeWithBrokenImage,
      image: {
        ...recipeWithBrokenImage.image,
        url: FIXED_IMGUR_URL,
      },
    });
  });
});
