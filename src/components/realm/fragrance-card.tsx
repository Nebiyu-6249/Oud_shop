import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { FragranceCard as Card } from "@/lib/catalog";
import { Price } from "@/components/price";
import { Flacon } from "@/components/flacon/flacon";

export async function FragranceCard({
  f,
  locale,
  realmName,
  heading: Heading = "h3",
}: {
  f: Card;
  locale: string;
  /** Shown above the name where products from several realms sit together. */
  realmName?: string;
  heading?: "h2" | "h3";
}) {
  const t = await getTranslations("Fragrance");
  const tForm = await getTranslations("Form");
  const tOrigin = await getTranslations("Origin");
  const name = locale === "ar" ? f.nameAr : f.nameEn;
  const sep = locale === "ar" ? "، " : ", ";
  return (
    <Link
      href={`/fragrance/${f.slug}`}
      className="group rule flex h-full flex-col border p-5 transition-colors duration-700 hover:border-realm-accent"
    >
      <Flacon
        params={f.flaconParams}
        id={`card-${f.slug}`}
        label={t("flaconLabel", { name })}
        className="mx-auto h-56 w-auto text-realm-accent"
      />
      {realmName && <p className="mt-4 text-sm tracking-[0.15em] text-realm-accent uppercase">{realmName}</p>}
      <Heading className={`font-display text-2xl group-hover:text-realm-accent ${realmName ? "mt-1" : "mt-4"}`}>{name}</Heading>
      <p className="mt-1 text-base text-realm-ink/70">
        {tForm(f.form)}
        {f.origin && `${sep}${tOrigin(f.origin)}`}
      </p>
      <p className="mt-auto pt-3 text-base">{t.rich("fromPrice", { price: () => <Price fils={f.fromFils} locale={locale} /> })}</p>
    </Link>
  );
}
