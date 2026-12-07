import { describe, expect, it } from "vitest";
import { planSampleSet, setPrice } from "./sample-set";

const picks = [
  { name: "Cambodian Dehn al Oud", sample: { variantId: "s1", priceFils: 440_00 } },
  { name: "Saffron Attar", sample: { variantId: "s2", priceFils: 95_00 } },
  { name: "Frost Cloister", sample: { variantId: "s3", priceFils: 120_50 } },
];
const none = new Set<string>();

describe("planSampleSet", () => {
  it("adds one sample of each pick, with the total and the VAT inside it", () => {
    const plan = planSampleSet(picks, { s1: 4, s2: 9, s3: 1 }, none);
    expect(plan.add).toEqual(["s1", "s2", "s3"]);
    expect(plan.soldOut).toEqual([]);
    expect(plan.totalFils).toBe(655_50);
    // 655.50 * 5 / 105 = 31.214..., rounded to the fils
    expect(plan.vatFils).toBe(3121);
    expect(setPrice(picks)).toBe(655_50);
  });

  it("skips a sold-out sample, names it, and leaves it out of the total", () => {
    // a variant missing from the stock read counts as sold out
    const plan = planSampleSet(picks, { s1: 0, s2: 3 }, none);
    expect(plan.add).toEqual(["s2"]);
    expect(plan.soldOut).toEqual(["Cambodian Dehn al Oud", "Frost Cloister"]);
    expect(plan.totalFils).toBe(95_00);
    expect(plan.vatFils).toBe(452);
  });

  it("does not add a sample twice when it is already in the cart, but counts it in the set", () => {
    const plan = planSampleSet(picks, { s1: 5, s2: 5, s3: 0 }, new Set(["s1", "s3"]));
    expect(plan.add).toEqual(["s2"]);
    expect(plan.soldOut).toEqual([]);
    expect(plan.totalFils).toBe(655_50);
  });

  it("ignores a pick with no sample", () => {
    const plan = planSampleSet([{ name: "Burner", sample: null }, picks[1]], { s2: 1 }, none);
    expect(plan.add).toEqual(["s2"]);
    expect(plan.soldOut).toEqual([]);
  });
});
