// Product structured data for a product page: one Offer per size, priced in
// dirhams with live availability. Pure, so it is tested without a page.

/** At or below this many left, a size reads "Only # left" and is LimitedAvailability. */
export const LOW_STOCK = 5;

export type JsonLdVariant = { id: string; label: string; sku: string; priceFils: number };

export function availability(stock: number) {
  if (stock <= 0) return "https://schema.org/OutOfStock";
  if (stock <= LOW_STOCK) return "https://schema.org/LimitedAvailability";
  return "https://schema.org/InStock";
}

export function productJsonLd(p: {
  name: string;
  description: string;
  category: string;
  /** Absolute URL of the product page. */
  url: string;
  /** Absolute URL of the product's image. */
  image: string;
  variants: (JsonLdVariant & { name: string })[];
  stock: Record<string, number>;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description,
    category: p.category,
    url: p.url,
    image: p.image,
    brand: { "@type": "Brand", name: "Asturlab" },
    offers: p.variants.map((v) => ({
      "@type": "Offer",
      name: v.name,
      sku: v.sku,
      url: p.url,
      // schema.org prices are plain decimals; the currency says which
      price: (v.priceFils / 100).toFixed(2),
      priceCurrency: "AED",
      availability: availability(p.stock[v.id] ?? 0),
      itemCondition: "https://schema.org/NewCondition",
    })),
  };
}

/** JSON for a <script> tag: no "<" survives, so the payload can never close the tag. */
export const jsonLdScript = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
