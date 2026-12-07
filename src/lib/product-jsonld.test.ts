import { describe, expect, it } from "vitest";
import { availability, jsonLdScript, productJsonLd } from "./product-jsonld";

const base = {
  name: "Cambodian Dehn al Oud",
  description: "A story.",
  category: "Dehn al oud",
  url: "https://example.test/en/fragrance/cambodian-dehn-al-oud",
  image: "https://example.test/en/fragrance/cambodian-dehn-al-oud/opengraph-image",
  variants: [
    { id: "a", label: "12 ml", name: "12 ml", sku: "CDO-12", priceFils: 2400_00 },
    { id: "b", label: "3 ml", name: "3 ml", sku: "CDO-3", priceFils: 650_50 },
    { id: "c", label: "2 ml", name: "Sample, 2 ml", sku: "CDO-S", priceFils: 440_00 },
  ],
  stock: { a: 12, b: 3 },
};

describe("productJsonLd", () => {
  it("offers every size in dirhams, as a decimal, with live availability", () => {
    const ld = productJsonLd(base);
    expect(ld["@type"]).toBe("Product");
    expect(ld.offers.map((o) => [o.sku, o.price, o.priceCurrency, o.availability])).toEqual([
      ["CDO-12", "2400.00", "AED", "https://schema.org/InStock"],
      ["CDO-3", "650.50", "AED", "https://schema.org/LimitedAvailability"],
      // a size with no stock row is sold out, never in stock by default
      ["CDO-S", "440.00", "AED", "https://schema.org/OutOfStock"],
    ]);
    expect(ld.offers.every((o) => o.url === base.url)).toBe(true);
  });

  it("draws the line between in stock, low and sold out where the page does", () => {
    expect([0, -1, 1, 5, 6].map(availability)).toEqual([
      "https://schema.org/OutOfStock",
      "https://schema.org/OutOfStock",
      "https://schema.org/LimitedAvailability",
      "https://schema.org/LimitedAvailability",
      "https://schema.org/InStock",
    ]);
  });

  it("can never close its script tag", () => {
    expect(jsonLdScript({ name: "</script><script>alert(1)</script>" })).not.toContain("<");
  });
});
