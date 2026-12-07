// What an oud house sells, in the order a Gulf visitor expects to find it.
// Each category is a URL slug and the product forms it holds.

export const CATEGORIES = [
  { slug: "oud-oil", forms: ["OUD_OIL"] },
  { slug: "oud-wood", forms: ["OUD_WOOD"] },
  { slug: "bakhoor", forms: ["BAKHOOR"] },
  { slug: "perfume-oil", forms: ["ATTAR"] },
  { slug: "perfume", forms: ["EDP", "EXTRAIT"] },
  { slug: "burners", forms: ["MABKHARA"] },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]["slug"];
export type ProductForm = (typeof CATEGORIES)[number]["forms"][number];

export const isCategory = (s: string): s is CategorySlug => CATEGORIES.some((c) => c.slug === s);

export function categoryOf(form: ProductForm): CategorySlug {
  return CATEGORIES.find((c) => (c.forms as readonly string[]).includes(form))!.slug;
}
