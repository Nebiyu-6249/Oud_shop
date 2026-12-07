import { getTranslations } from "next-intl/server";
import { type FragranceDetail, getStock } from "@/lib/catalog";
import { jsonLdScript, productJsonLd } from "@/lib/product-jsonld";
import { absoluteUrl } from "@/lib/site-url";
import { formatVariantLabel } from "@/lib/units";

/**
 * The product's structured data. It reads live stock, so it renders inside a
 * Suspense boundary; the script still arrives in the page's HTML response.
 */
export async function ProductJsonLd({ f, locale }: { f: FragranceDetail; locale: string }) {
  const [stock, tForm] = await Promise.all([getStock(f.id), getTranslations("Form")]);
  const ar = locale === "ar";
  const path = `/${locale}/fragrance/${f.slug}`;
  const data = productJsonLd({
    name: ar ? f.nameAr : f.nameEn,
    description: ar ? f.storyAr : f.storyEn,
    category: tForm(f.form),
    url: absoluteUrl(path),
    image: absoluteUrl(`${path}/opengraph-image`),
    variants: f.variants.map((v) => ({ ...v, name: formatVariantLabel(v.label, locale) })),
    stock,
  });
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(data) }} />;
}
