import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import * as rootParams from "next/root-params";
import { Link } from "@/i18n/navigation";
import { alternates } from "@/i18n/alternates";
import { CATEGORIES, isCategory } from "@/lib/categories";
import { ShopView } from "@/components/shop/shop-view";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ category: c.slug }));
}

/**
 * The shop renders whole on the server before it responds, never streamed:
 * its grid depends on the query string, and a streamed grid would need
 * JavaScript to appear. Every filter and sort is a plain link, so the page
 * works with JavaScript off.
 */
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[locale]/shop/[category]">): Promise<Metadata> {
  const { category } = await params;
  if (!isCategory(category)) return {};
  const locale = await rootParams.locale();
  const [tCat, tIntro] = await Promise.all([getTranslations("Category"), getTranslations("CategoryIntro")]);
  return { title: tCat(category), description: tIntro(category), alternates: alternates(locale, `/shop/${category}`) };
}

/** One category of the shop, with the same filters and sort as /shop. */
export default async function CategoryPage({ params, searchParams }: PageProps<"/[locale]/shop/[category]">) {
  const { category } = await params;
  if (!isCategory(category)) notFound();
  const locale = await rootParams.locale();
  const [t, tCat, tIntro] = await Promise.all([getTranslations("Shop"), getTranslations("Category"), getTranslations("CategoryIntro")]);
  return (
    <main id="main" className="relative mx-auto max-w-7xl px-5 py-14 sm:px-10">
      <Link href="/shop" className="text-sm tracking-[0.2em] text-realm-accent uppercase underline-offset-4 hover:underline">
        {t("title")}
      </Link>
      <h1 className="font-display mt-3 text-5xl text-realm-accent sm:text-6xl">{tCat(category)}</h1>
      <p className="mt-4 max-w-2xl text-xl leading-relaxed text-realm-ink/85">{tIntro(category)}</p>
      <ShopView searchParams={searchParams} category={category} locale={locale} />
    </main>
  );
}
