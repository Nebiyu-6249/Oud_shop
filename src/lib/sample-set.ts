// "Try all three": one sample of each of the astrolabe's three picks, added
// to the cart in one go. Pure, so the rules are tested without a browser.

import { lineTotal, vatFromInclusive } from "./money";

export type SamplePick = { name: string; sample: { variantId: string; priceFils: number } | null };

export type SampleSetPlan = {
  /** Variant ids to add, one of each. */
  add: string[];
  /** Picks whose sample is sold out, by name, in the picks' order. */
  soldOut: string[];
  /** What the samples added (or already in the cart) cost, VAT included, and the VAT in it. */
  totalFils: number;
  vatFils: number;
};

/** What a full set would cost if every sample were in stock: the price on the button. */
export function setPrice(picks: SamplePick[]) {
  return picks.reduce((s, p) => s + (p.sample ? p.sample.priceFils : 0), 0);
}

/**
 * Which samples to add, given live stock and what is already in the cart. A
 * sample already in the cart counts toward the set and is not added twice; a
 * sold-out sample is skipped and named, so the visitor is told.
 */
export function planSampleSet(picks: SamplePick[], stock: Record<string, number>, inCart: ReadonlySet<string>): SampleSetPlan {
  const add: string[] = [];
  const soldOut: string[] = [];
  let totalFils = 0;
  for (const p of picks) {
    if (!p.sample) continue;
    const { variantId, priceFils } = p.sample;
    if (inCart.has(variantId)) {
      totalFils += lineTotal(priceFils, 1);
    } else if ((stock[variantId] ?? 0) > 0) {
      add.push(variantId);
      totalFils += lineTotal(priceFils, 1);
    } else {
      soldOut.push(p.name);
    }
  }
  return { add, soldOut, totalFils, vatFils: vatFromInclusive(totalFils) };
}
