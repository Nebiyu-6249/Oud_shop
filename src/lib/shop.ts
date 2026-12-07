// The shop's filters and sort, as pure functions of the query string. Every
// control on /shop is a plain link to another query, so the page works with
// JavaScript off and every view has its own URL.

import { CATEGORIES, type CategorySlug, type ProductForm, categoryOf, isCategory } from "./categories";

export const FAMILIES = ["FLORAL", "AMBER", "WOODY", "FRESH"] as const;
export type FamilyKey = (typeof FAMILIES)[number];

/** Price bands on the cheapest full size, in fils. */
export const PRICE_BANDS = [
  { key: "under-300", min: 0, max: 300_00 },
  { key: "300-700", min: 300_00, max: 700_00 },
  { key: "700-1500", min: 700_00, max: 1500_00 },
  { key: "over-1500", min: 1500_00, max: Infinity },
] as const;
export type PriceBand = (typeof PRICE_BANDS)[number]["key"];

export const SORTS = ["featured", "price-asc", "price-desc"] as const;
export type Sort = (typeof SORTS)[number];

export type ShopQuery = {
  category?: CategorySlug;
  realm?: string;
  family?: FamilyKey;
  price?: PriceBand;
  sort: Sort;
};

/** What the shop needs to know about a product. */
export type ShopProduct = {
  slug: string;
  form: ProductForm;
  family: FamilyKey | null;
  realmSlug: string;
  /** The cheapest full size: the price the bands and sort use. */
  fromFils: number;
  /** Position in the house's featured order. */
  featured: number;
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Reads the query, dropping anything unknown, so a hand-edited URL never errors. */
export function parseShopQuery(sp: Record<string, string | string[] | undefined>, realmSlugs: readonly string[]): ShopQuery {
  const category = one(sp.category);
  const realm = one(sp.realm);
  const family = one(sp.family);
  const price = one(sp.price);
  const sort = one(sp.sort);
  return {
    category: category && isCategory(category) ? category : undefined,
    realm: realm && realmSlugs.includes(realm) ? realm : undefined,
    family: FAMILIES.includes(family as FamilyKey) ? (family as FamilyKey) : undefined,
    price: PRICE_BANDS.some((b) => b.key === price) ? (price as PriceBand) : undefined,
    sort: SORTS.includes(sort as Sort) ? (sort as Sort) : "featured",
  };
}

type Facet = "category" | "realm" | "family" | "price";

function matches(p: ShopProduct, q: ShopQuery, skip?: Facet) {
  if (skip !== "category" && q.category && categoryOf(p.form) !== q.category) return false;
  if (skip !== "realm" && q.realm && p.realmSlug !== q.realm) return false;
  if (skip !== "family" && q.family && p.family !== q.family) return false;
  if (skip !== "price" && q.price) {
    const band = PRICE_BANDS.find((b) => b.key === q.price)!;
    if (p.fromFils < band.min || p.fromFils >= band.max) return false;
  }
  return true;
}

export function filterProducts<T extends ShopProduct>(products: T[], q: ShopQuery): T[] {
  const out = products.filter((p) => matches(p, q));
  const byPrice = (a: T, b: T) => a.fromFils - b.fromFils || a.featured - b.featured;
  if (q.sort === "price-asc") return out.sort(byPrice);
  if (q.sort === "price-desc") return out.sort((a, b) => -byPrice(a, b));
  return out.sort((a, b) => a.featured - b.featured);
}

/**
 * How many products each option would show, given every other active
 * filter: the count beside a link is what clicking it gives.
 */
export function facetCounts(products: ShopProduct[], q: ShopQuery) {
  const count = (facet: Facet, test: (p: ShopProduct) => boolean) => products.filter((p) => matches(p, q, facet) && test(p)).length;
  return {
    category: Object.fromEntries(CATEGORIES.map((c) => [c.slug, count("category", (p) => categoryOf(p.form) === c.slug)])) as Record<
      CategorySlug,
      number
    >,
    realm: (slugs: readonly string[]) => Object.fromEntries(slugs.map((s) => [s, count("realm", (p) => p.realmSlug === s)])),
    family: Object.fromEntries(FAMILIES.map((f) => [f, count("family", (p) => p.family === f)])) as Record<FamilyKey, number>,
    price: Object.fromEntries(
      PRICE_BANDS.map((b) => [b.key, count("price", (p) => p.fromFils >= b.min && p.fromFils < b.max)]),
    ) as Record<PriceBand, number>,
  };
}

/**
 * The query string for the current view with one thing changed. Setting a
 * filter to its current value clears it (the link toggles); the default sort
 * is left out of the URL.
 */
export function queryWith(q: ShopQuery, change: Partial<Record<keyof ShopQuery, string | undefined>>, opts: { omitCategory?: boolean } = {}) {
  const next: Record<string, string | undefined> = { ...q, ...change };
  for (const key of Object.keys(change) as (keyof ShopQuery)[]) {
    if (key !== "sort" && change[key] !== undefined && change[key] === q[key]) next[key] = undefined;
  }
  const params = new URLSearchParams();
  for (const key of ["category", "realm", "family", "price", "sort"] as const) {
    const v = next[key];
    if (!v || (key === "sort" && v === "featured") || (key === "category" && opts.omitCategory)) continue;
    params.set(key, v);
  }
  const s = params.toString();
  return s ? `?${s}` : "";
}

export const hasFilters = (q: ShopQuery) => Boolean(q.category || q.realm || q.family || q.price);
