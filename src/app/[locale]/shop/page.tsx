import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import * as rootParams from "next/root-params";
import { alternates } from "@/i18n/alternates";
import { ShopView } from "@/components/shop/shop-view";

/**
 * The shop renders whole on the server before it responds, never streamed:
 * its grid depends on the query string, and a streamed grid would need
 * JavaScript to appear. Every filter and sort is a plain link, so the page
 * works with JavaScript off.
 */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootParams.locale();
  const t = await getTranslations("Shop");
  return { title: t("title"), description: t("intro"), alternates: alternates(locale, "/shop") };
}

/** Every product, filtered and sorted from the query string. */
export default async function ShopPage({ searchParams }: PageProps<"/[locale]/shop">) {
  const locale = await rootParams.locale();
  const t = await getTranslations("Shop");
  return (
    <main id="main" className="relative mx-auto max-w-7xl px-5 py-14 sm:px-10">
      <h1 className="font-display text-5xl text-realm-accent sm:text-6xl">{t("title")}</h1>
      <p className="mt-4 max-w-2xl text-xl leading-relaxed text-realm-ink/85">{t("intro")}</p>
      <ShopView searchParams={searchParams} locale={locale} />
    </main>
  );
}
