import { describe, expect, it } from "vitest";
import { type ShopProduct, facetCounts, filterProducts, parseShopQuery, queryWith } from "./shop";

const REALMS = ["frost", "ember"];
const p = (slug: string, form: ShopProduct["form"], family: ShopProduct["family"], realmSlug: string, aed: number, featured: number): ShopProduct => ({
  slug,
  form,
  family,
  realmSlug,
  fromFils: aed * 100,
  featured,
});
const PRODUCTS = [
  p("oil", "OUD_OIL", "WOODY", "ember", 650, 0),
  p("wood", "OUD_WOOD", "WOODY", "frost", 380, 1),
  p("edp", "EDP", "FRESH", "frost", 650, 2),
  p("attar", "ATTAR", "AMBER", "ember", 145, 3),
  p("burner", "MABKHARA", null, "ember", 420, 4),
  p("grand", "EXTRAIT", "AMBER", "ember", 1890, 5),
];

describe("parseShopQuery", () => {
  it("keeps known values and drops the rest", () => {
    expect(parseShopQuery({ category: "oud-oil", realm: "ember", family: "WOODY", price: "300-700", sort: "price-asc" }, REALMS)).toEqual({
      category: "oud-oil",
      realm: "ember",
      family: "WOODY",
      price: "300-700",
      sort: "price-asc",
    });
    expect(parseShopQuery({ category: "tea", realm: "moon", family: "woody", price: "free", sort: "random" }, REALMS)).toEqual({
      category: undefined,
      realm: undefined,
      family: undefined,
      price: undefined,
      sort: "featured",
    });
    expect(parseShopQuery({ realm: ["ember", "frost"] }, REALMS).realm).toBe("ember");
  });
});

describe("filterProducts", () => {
  const q = (o: object) => ({ sort: "featured" as const, ...o });

  it("filters by category, realm, family and price band together", () => {
    expect(filterProducts(PRODUCTS, q({ category: "perfume" })).map((x) => x.slug)).toEqual(["edp", "grand"]);
    expect(filterProducts(PRODUCTS, q({ realm: "ember", family: "AMBER" })).map((x) => x.slug)).toEqual(["attar", "grand"]);
    expect(filterProducts(PRODUCTS, q({ price: "300-700" })).map((x) => x.slug)).toEqual(["oil", "wood", "edp", "burner"]);
    expect(filterProducts(PRODUCTS, q({ price: "over-1500" })).map((x) => x.slug)).toEqual(["grand"]);
  });

  it("sorts by featured order or price, breaking ties by featured order", () => {
    expect(filterProducts(PRODUCTS, q({ sort: "price-asc" })).map((x) => x.slug)).toEqual(["attar", "wood", "burner", "oil", "edp", "grand"]);
    expect(filterProducts(PRODUCTS, q({ sort: "price-desc" })).map((x) => x.slug)).toEqual(["grand", "edp", "oil", "burner", "wood", "attar"]);
  });
});

describe("facetCounts", () => {
  it("counts what each link would show, given the other filters", () => {
    const counts = facetCounts(PRODUCTS, { realm: "ember", family: "AMBER", sort: "featured" });
    // the family facet ignores the active family, but keeps the realm
    expect(counts.family).toEqual({ FLORAL: 0, AMBER: 2, WOODY: 1, FRESH: 0 });
    // the realm facet ignores the active realm, but keeps the family
    expect(counts.realm(REALMS)).toEqual({ frost: 0, ember: 2 });
    expect(counts.category["perfume-oil"]).toBe(1);
    expect(counts.price["under-300"]).toBe(1);
  });
});

describe("queryWith", () => {
  const base = { realm: "ember", sort: "featured" as const };

  it("adds a filter and keeps the others", () => {
    expect(queryWith(base, { family: "WOODY" })).toBe("?realm=ember&family=WOODY");
  });

  it("toggles a filter off when it is already set", () => {
    expect(queryWith(base, { realm: "ember" })).toBe("");
  });

  it("leaves the default sort and, on a category page, the category out of the URL", () => {
    expect(queryWith({ ...base, sort: "price-asc" }, { sort: "featured" })).toBe("?realm=ember");
    expect(queryWith({ category: "oud-oil", sort: "featured" }, { price: "300-700" }, { omitCategory: true })).toBe("?price=300-700");
  });
});
