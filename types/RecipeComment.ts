export interface RecipeComment {
  id: string;
  recipeId: string;
  text: string;
  created: string;
  updated: string;
  author: {
    name: string;
    avatar?: {
      url: string;
      alt?: string;
    } | null;
  };
}
