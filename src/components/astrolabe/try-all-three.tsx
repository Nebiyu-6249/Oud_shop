"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { Price } from "@/components/price";
import { cart } from "@/components/cart/store";
import { type SamplePick, type SampleSetPlan, planSampleSet, setPrice } from "@/lib/sample-set";
import { sampleStock } from "@/lib/sample-stock-action";
import { joinList } from "@/lib/text";

/**
 * One click for a sample of each of the three picks. Stock is checked live
 * first; a sold-out sample is left out and named. The status line says what
 * was added and what the set costs, VAT included.
 */
export function TryAllThree({ picks, locale }: { picks: SamplePick[]; locale: string }) {
  const t = useTranslations("Finder");
  const [state, setState] = useState<"idle" | "busy" | "failed" | SampleSetPlan>("idle");
  const withSamples = picks.filter((p) => p.sample);
  if (withSamples.length === 0) return null;

  async function go() {
    setState("busy");
    try {
      const stock = await sampleStock(withSamples.map((p) => p.sample!.variantId));
      const plan = planSampleSet(withSamples, stock, cart.ids());
      for (const id of plan.add) cart.add(id, 1);
      setState(plan);
    } catch {
      setState("failed");
    }
  }

  const plan = typeof state === "object" ? state : null;
  const inSet = plan ? withSamples.length - plan.soldOut.length : 0;

  return (
    <div className="mt-6">
      <button
        type="button"
        onClick={go}
        disabled={state === "busy"}
        className="font-display inline-block bg-realm-accent px-6 py-3 text-lg tracking-[0.08em] text-realm-base hover:bg-realm-ink disabled:opacity-60"
      >
        {state === "busy" ? t("tryAllBusy") : t("tryAll")}
      </button>
      <p className="mt-2 text-base text-realm-ink/70">{t.rich("tryAllNote", { price: () => <Price fils={setPrice(withSamples)} locale={locale} /> })}</p>
      <div role="status" aria-live="polite" className="mt-3 text-base">
        {state === "failed" && <p>{t("tryAllFailed")}</p>}
        {plan && inSet === 0 && <p>{t("tryAllNone")}</p>}
        {plan && inSet > 0 && (
          <p>
            {t.rich("tryAllAdded", {
              count: inSet,
              price: () => <Price fils={plan.totalFils} locale={locale} />,
              vat: () => <Price fils={plan.vatFils} locale={locale} />,
            })}{" "}
            <Link href="/cart" className="text-realm-accent underline underline-offset-4">
              {t("viewCart")}
            </Link>
          </p>
        )}
        {plan && inSet > 0 && plan.soldOut.length > 0 && (
          <p className="mt-1">{t("tryAllSoldOut", { names: joinList(plan.soldOut, locale) })}</p>
        )}
      </div>
    </div>
  );
}
