import type { CSSProperties, ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getRealms, getShopProducts } from "@/lib/catalog";
import { CATEGORIES, type CategorySlug } from "@/lib/categories";
import { paletteStyle } from "@/lib/palette";
import {
  FAMILIES,
  PRICE_BANDS,
  SORTS,
  type ShopQuery,
  facetCounts,
  filterProducts,
  hasFilters,
  parseShopQuery,
  queryWith,
} from "@/lib/shop";
import { FragranceCard } from "@/components/realm/fragrance-card";
import { Price } from "@/components/price";

type SearchParams = Record<string, string | string[] | undefined>;

const optionClass =
  "inline-flex items-baseline gap-2 py-1 text-base underline-offset-4 hover:text-realm-accent hover:underline aria-[current=true]:text-realm-accent aria-[current=true]:underline";

/** One filter option: a link to the view with it toggled, and how many products that view holds. */
function Option({ href, selected, count, children }: { href: string; selected: boolean; count: number; children: ReactNode }) {
  if (count === 0 && !selected) {
    return (
      <span className="inline-flex items-baseline gap-2 py-1 text-base text-realm-ink/40">
        {children} <span className="tabular-nums">(0)</span>
      </span>
    );
  }
  return (
    <Link href={href} aria-current={selected ? "true" : undefined} className={optionClass} scroll={false}>
      {children} <span className="text-sm text-realm-ink/60 tabular-nums">({count})</span>
    </Link>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="font-display text-sm tracking-[0.2em] text-realm-accent uppercase">{title}</h2>
      <ul className="mt-2 flex flex-wrap gap-x-5 lg:block">{children}</ul>
    </div>
  );
}

/**
 * The shop: every product (or one category's), filtered by realm, family and
 * price band and sorted, all from the query string. Rendered on the server;
 * every control is a link, so it works with JavaScript off.
 */
export async function ShopView({
  searchParams,
  category,
  locale,
}: {
  searchParams: Promise<SearchParams>;
  /** Set on /shop/[category]: the category is the page, not a filter. */
  category?: CategorySlug;
  locale: string;
}) {
  const ar = locale === "ar";
  const [sp, realms, products, t, tCat, tFamily] = await Promise.all([
    searchParams,
    getRealms(),
    getShopProducts(),
    getTranslations("Shop"),
    getTranslations("Category"),
    getTranslations("Family"),
  ]);
  const realmSlugs = realms.map((r) => r.slug);
  const parsed = parseShopQuery(sp, realmSlugs);
  const q: ShopQuery = category ? { ...parsed, category } : parsed;
  const shown = filterProducts(products, q);
  const counts = facetCounts(products, q);
  const realmCounts = counts.realm(realmSlugs);

  // on a category page the category lives in the path, so links keep it there
  const base = category ? `/shop/${category}` : "/shop";
  const href = (change: Parameters<typeof queryWith>[1]) => `${base}${queryWith(q, change, { omitCategory: Boolean(category) })}`;
  const price = (fils: number) => <Price fils={fils} locale={locale} />;
  const band = (key: (typeof PRICE_BANDS)[number]["key"]) => {
    const b = PRICE_BANDS.find((x) => x.key === key)!;
    if (b.min === 0) return t.rich("bandUnder", { price: () => price(b.max) });
    if (b.max === Infinity) return t.rich("bandOver", { price: () => price(b.min) });
    return t.rich("bandBetween", { low: () => price(b.min), high: () => price(b.max) });
  };
  const sortLabel = { featured: t("sortFeatured"), "price-asc": t("sortPriceAsc"), "price-desc": t("sortPriceDesc") } as const;
  const filtered = hasFilters(category ? { ...q, category: undefined } : q);

  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-[15rem_1fr]">
      <nav aria-label={t("filters")} className="space-y-6">
        <Group title={t("category")}>
          <li>
            <Link href={`/shop${queryWith(q, { category: undefined }, { omitCategory: true })}`} aria-current={!q.category ? "true" : undefined} className={optionClass}>
              {t("everything")}
            </Link>
          </li>
          {CATEGORIES.map((c) => (
            <li key={c.slug}>
              <Option
                href={category ? `/shop/${c.slug}${queryWith(q, {}, { omitCategory: true })}` : href({ category: c.slug })}
                selected={q.category === c.slug}
                count={counts.category[c.slug]}
              >
                {tCat(c.slug)}
              </Option>
            </li>
          ))}
        </Group>
        <Group title={t("realm")}>
          {realms.map((r) => (
            <li key={r.slug}>
              <Option href={href({ realm: r.slug })} selected={q.realm === r.slug} count={realmCounts[r.slug]}>
                {ar ? r.nameAr : r.nameEn}
              </Option>
            </li>
          ))}
        </Group>
        <Group title={t("family")}>
          {FAMILIES.map((f) => (
            <li key={f}>
              <Option href={href({ family: f })} selected={q.family === f} count={counts.family[f]}>
                {tFamily(f)}
              </Option>
            </li>
          ))}
        </Group>
        <Group title={t("price")}>
          {PRICE_BANDS.map((b) => (
            <li key={b.key}>
              <Option href={href({ price: b.key })} selected={q.price === b.key} count={counts.price[b.key]}>
                {band(b.key)}
              </Option>
            </li>
          ))}
        </Group>
        {filtered && (
          <p>
            <Link href={category ? base : "/shop"} className="text-base text-realm-accent underline underline-offset-4">
              {t("clear")}
            </Link>
          </p>
        )}
      </nav>

      <section aria-labelledby="results-heading">
        <div className="rule flex flex-wrap items-baseline justify-between gap-4 border-b pb-4">
          <h2 id="results-heading" className="text-base text-realm-ink/75" aria-live="polite">
            {t("results", { count: shown.length })}
          </h2>
          <nav aria-label={t("sort")} className="flex flex-wrap items-baseline gap-x-4">
            <span className="text-sm text-realm-ink/60">{t("sort")}</span>
            {SORTS.map((s) => (
              <Link key={s} href={href({ sort: s })} aria-current={q.sort === s ? "true" : undefined} className={optionClass} scroll={false}>
                {sortLabel[s]}
              </Link>
            ))}
          </nav>
        </div>

        {shown.length === 0 ? (
          <div className="py-16 text-center">
            <p className="font-display text-2xl text-realm-accent">{t("emptyTitle")}</p>
            <p className="mx-auto mt-3 max-w-md text-lg text-realm-ink/80">{t("emptyBody")}</p>
            <p className="mt-6 flex flex-wrap justify-center gap-6">
              <Link href={category ? base : "/shop"} className="text-base text-realm-accent underline underline-offset-4">
                {t("clear")}
              </Link>
              <Link href="/finder" className="text-base text-realm-accent underline underline-offset-4">
                {t("emptyCta")}
              </Link>
            </p>
          </div>
        ) : (
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((f) => (
              <li key={f.slug} style={paletteStyle(f.realmPalette) as CSSProperties} className="bg-realm-base text-realm-ink">
                <FragranceCard f={f} locale={locale} realmName={ar ? f.realmNameAr : f.realmNameEn} heading="h3" />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
