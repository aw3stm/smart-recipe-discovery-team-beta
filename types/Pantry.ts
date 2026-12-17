export interface PantryCredentials {
  accessToken: string;
  apiKey: string;
}

export interface CreatePantryItemData {
  name: string;
  quantity: number;
  unit: string;
  category: string;
}

// PUT accepts any non-empty subset of the writable fields.
export type UpdatePantryItemData = {
  [K in keyof CreatePantryItemData]: Pick<CreatePantryItemData, K> &
    Partial<Omit<CreatePantryItemData, K>>;
}[keyof CreatePantryItemData];

interface PantryMedia {
  url: string;
  alt: string;
}

export interface PantryItem extends CreatePantryItemData {
  id: string;
  owner: {
    name: string;
    email: string;
    bio: string | null;
    avatar: PantryMedia | null;
    banner: PantryMedia | null;
  };
  /** JSON timestamp strings, not JavaScript Date instances. */
  created: string;
  updated: string;
}

export interface PantryPaginationMeta {
  isFirstPage: boolean;
  isLastPage: boolean;
  currentPage: number;
  previousPage: number | null;
  nextPage: number | null;
  pageCount: number;
  totalCount: number;
}

export interface PantryItemsResponse {
  data: PantryItem[];
  meta: PantryPaginationMeta;
}

export interface PantryItemResponse {
  data: PantryItem;
  meta: Record<string, unknown>;
}

export interface PantryListOptions {
  page?: number;
  limit?: number;
  sort?: keyof PantryItem;
  sortOrder?: "asc" | "desc";
}
