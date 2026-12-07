import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LocaleSwitch } from "./locale-switch";

const link = "text-base text-realm-ink/80 underline-offset-4 hover:text-realm-accent hover:underline";

/** On every page: what this site is, who made it, and the main ways around it. */
export async function SiteFooter() {
  const t = await getTranslations("Footer");
  const tSite = await getTranslations("Site");
  const locale = await getLocale();
  return (
    <footer className="rule relative border-t bg-night px-5 py-10 sm:px-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-xl space-y-2 text-base text-realm-ink/75">
          <p>{t("fiction")}</p>
          <p>
            {t.rich("portfolio", {
              link: (chunks) => (
                <a href="https://nebiyuelias.tech" className="text-realm-accent underline underline-offset-4">
                  {chunks}
                </a>
              ),
            })}
          </p>
        </div>
        <nav aria-label={t("nav")}>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            <li>
              <Link href="/shop" className={link}>
                {tSite("shop")}
              </Link>
            </li>
            <li>
              <Link href="/rituals" className={link}>
                {tSite("rituals")}
              </Link>
            </li>
            <li>
              <Link href="/finder" className={link}>
                {tSite("finder")}
              </Link>
            </li>
            <li>
              <LocaleSwitch label={tSite("switchLocale")} target={locale === "ar" ? "en" : "ar"} />
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
