import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import * as rootParams from "next/root-params";
import { Link } from "@/i18n/navigation";
import { alternates } from "@/i18n/alternates";
import type { CategorySlug } from "@/lib/categories";
import type { FlaconParams } from "@/lib/flacon";
import { Flacon } from "@/components/flacon/flacon";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootParams.locale();
  const t = await getTranslations("Rituals");
  return { title: t("title"), description: t("description"), alternates: alternates(locale, "/rituals") };
}

/**
 * The sections, in the order a visitor new to oud needs them: what burns,
 * what it burns on, how it is shared, how the oil is worn, the custom as a
 * whole, then what the sizes and the sourcing mean. Ids are the anchors the
 * product pages' "How to use" links point at.
 */
const SECTIONS: { id: string; paras: number; shop?: CategorySlug[]; drawings?: FlaconParams[] }[] = [
  { id: "chips", paras: 2, shop: ["oud-wood", "bakhoor"], drawings: [{ kind: "chest", ornament: "agarwood" }] },
  {
    id: "burners",
    paras: 2,
    shop: ["burners"],
    drawings: [
      { kind: "mabkhara", heat: "charcoal", ornament: "agarwood" },
      { kind: "mabkhara", heat: "electric", ornament: "boswellia" },
    ],
  },
  { id: "majlis", paras: 2 },
  { id: "wear", paras: 2, shop: ["oud-oil", "perfume"] },
  { id: "dukhoon", paras: 2, shop: ["bakhoor"] },
  { id: "tola", paras: 2, shop: ["oud-oil"] },
  { id: "sourcing", paras: 2, shop: ["oud-wood", "oud-oil"] },
];

export default async function RitualsPage() {
  const t = await getTranslations("Rituals");
  const tCat = await getTranslations("Category");
  // keys are built from the section ids above, so they are checked by the messages test, not the compiler
  const tx = t as unknown as (key: string) => string;

  return (
    <main id="main" className="relative mx-auto max-w-4xl px-5 py-14 sm:px-10">
      <h1 className="font-display text-5xl text-realm-accent sm:text-6xl">{t("title")}</h1>
      <p className="mt-4 max-w-2xl text-xl leading-relaxed text-realm-ink/85">{t("intro")}</p>

      <nav aria-labelledby="contents-heading" className="rule mt-10 border-y py-6">
        <h2 id="contents-heading" className="font-display text-sm tracking-[0.2em] text-realm-accent uppercase">
          {t("contents")}
        </h2>
        <ol className="mt-3 grid gap-x-8 gap-y-1 sm:grid-cols-2">
          {SECTIONS.map((s, i) => (
            <li key={s.id} className="flex gap-3 text-base">
              <span className="text-realm-ink/50 tabular-nums">{i + 1}</span>
              <a href={`#${s.id}`} className="underline-offset-4 hover:text-realm-accent hover:underline">
                {tx(`${s.id}Title`)}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {SECTIONS.map((s) => (
        <section key={s.id} id={s.id} aria-labelledby={`${s.id}-heading`} className="mt-16 scroll-mt-8">
          <h2 id={`${s.id}-heading`} className="font-display text-3xl text-realm-accent sm:text-4xl">
            {tx(`${s.id}Title`)}
          </h2>
          <div className={s.drawings ? "mt-6 grid gap-8 sm:grid-cols-[1fr_auto] sm:items-start" : "mt-6"}>
            <div className="space-y-4">
              {Array.from({ length: s.paras }, (_, i) => (
                <p key={i} className="text-lg leading-relaxed">
                  {tx(`${s.id}${i + 1}`)}
                </p>
              ))}
            </div>
            {s.drawings && (
              <div className="flex justify-center gap-4">
                {s.drawings.map((d, i) => (
                  <Flacon key={i} params={d} id={`ritual-${s.id}-${i}`} label="" className="h-44 w-auto text-realm-accent sm:h-52" />
                ))}
              </div>
            )}
          </div>
          {s.shop && (
            <p className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-base">
              <span className="text-realm-ink/65">{t("inShop")}</span>
              {s.shop.map((c) => (
                <Link key={c} href={`/shop/${c}`} className="text-realm-accent underline underline-offset-4">
                  {tCat(c)}
                </Link>
              ))}
            </p>
          )}
        </section>
      ))}
    </main>
  );
}
