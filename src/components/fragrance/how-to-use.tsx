import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { ProductForm } from "@/lib/categories";
import type { FlaconParams } from "@/lib/flacon";

/** Which section of /rituals says more about each form. */
export const RITUAL_FOR: Record<ProductForm, string> = {
  OUD_OIL: "wear",
  OUD_WOOD: "chips",
  BAKHOOR: "chips",
  MABKHARA: "burners",
  ATTAR: "dukhoon",
  EDP: "wear",
  EXTRAIT: "wear",
};

/** How to use the product, chosen by its form (and, for a burner, by its heat). */
export async function HowToUse({ form, params }: { form: ProductForm; params: FlaconParams }) {
  const t = await getTranslations("HowTo");
  const key = params.kind === "mabkhara" ? (`MABKHARA_${params.heat}` as const) : form === "MABKHARA" ? "MABKHARA_charcoal" : form;
  return (
    <section aria-labelledby="how-heading">
      <h2 id="how-heading" className="font-display text-2xl text-realm-accent">
        {t("title")}
      </h2>
      <p className="mt-3 text-lg leading-relaxed">{t(key)}</p>
      <p className="mt-3">
        <Link href={`/rituals#${RITUAL_FOR[form]}`} className="text-base text-realm-accent underline underline-offset-4">
          {t("more")}
        </Link>
      </p>
    </section>
  );
}
