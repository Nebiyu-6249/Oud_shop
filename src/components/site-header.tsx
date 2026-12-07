import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { CATEGORIES } from "@/lib/categories";
import { LocaleSwitch } from "./locale-switch";
import { CartLink } from "./cart/cart-link";

const link = "text-base text-realm-ink/85 underline-offset-4 hover:text-realm-accent hover:underline";

/**
 * One navigation tree at every width. Wide screens show the shop's
 * categories inline; narrower ones fold them behind a Shop button that opens
 * a full-height sheet. The sheet is a native popover, so it opens, closes on
 * Escape or a tap outside, and returns focus without any script. Where
 * popovers are unsupported the list simply stays in the page.
 */
export async function SiteHeader() {
  const t = await getTranslations("Site");
  const tCat = await getTranslations("Category");
  const locale = await getLocale();
  const messages = await getMessages();
  return (
    <header className="site-header rule flex items-center justify-between gap-6 border-b px-5 py-4 sm:px-10">
      <Link href="/" className="font-display text-xl tracking-[0.2em] text-realm-accent uppercase">
        {t("name")}
      </Link>
      <nav aria-label={t("nav")} className="flex items-center gap-4 xl:gap-6">
        <button
          type="button"
          popoverTarget="shop-menu"
          aria-controls="shop-menu"
          className={`shop-toggle ${link} xl:hidden`}
        >
          {t("shop")}
        </button>
        <div id="shop-menu" popover="auto" className="shop-menu">
          <div className="shop-menu-head">
            <span className="font-display text-xl tracking-[0.2em] text-realm-accent uppercase">{t("name")}</span>
            <button type="button" popoverTarget="shop-menu" popoverTargetAction="hide" className={link}>
              {t("close")}
            </button>
          </div>
          <ul className="shop-menu-list">
            <li>
              <Link href="/shop" className={`${link} font-display xl:font-body`}>
                {t("shop")}
              </Link>
            </li>
            {CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link href={`/shop/${c.slug}`} className={link}>
                  {tCat(c.slug)}
                </Link>
              </li>
            ))}
            {/* on phones the rest of the navigation lives in the sheet too */}
            <li className="sm:hidden">
              <Link href="/finder" className={link}>
                {t("finder")}
              </Link>
            </li>
            <li className="sm:hidden">
              <Link href="/rituals" className={link}>
                {t("rituals")}
              </Link>
            </li>
          </ul>
        </div>
        <Link href="/finder" className={`${link} hidden sm:inline`}>
          {t("finder")}
        </Link>
        <Link href="/rituals" className={`${link} hidden sm:inline`}>
          {t("rituals")}
        </Link>
        <NextIntlClientProvider messages={{ Site: { cart: t("cart"), cartCount: messages.Site.cartCount } }}>
          <CartLink />
        </NextIntlClientProvider>
        <LocaleSwitch label={t("switchLocale")} target={locale === "ar" ? "en" : "ar"} />
      </nav>
    </header>
  );
}
