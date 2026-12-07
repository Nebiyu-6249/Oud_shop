import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import ar from "../../messages/ar.json";
import { fragrances, notes, realms, type SeedFragrance } from "../../prisma/seed-data";
import { validateCatalogue } from "../../prisma/validate";

const messages = [en, ar];
const check = (fs: SeedFragrance[]) => () => validateCatalogue({ realms, notes, fragrances: fs }, messages);
/** The catalogue with one product changed. */
const withChange = (slug: string, change: (f: SeedFragrance) => SeedFragrance) =>
  check(fragrances.map((f) => (f.slug === slug ? change(structuredClone(f)) : f)));

const byForm = (form: SeedFragrance["form"]) => fragrances.filter((f) => f.form === form);
const aed = (fils: number) => fils / 100;

describe("the catalogue", () => {
  it("passes its own rules", () => {
    expect(check(fragrances)).not.toThrow();
  });

  it("is an oud house's: 20 products, with oud oil, oud wood and burners", () => {
    expect(fragrances).toHaveLength(20);
    expect(byForm("OUD_OIL")).toHaveLength(3);
    expect(byForm("OUD_WOOD")).toHaveLength(3);
    expect(byForm("MABKHARA")).toHaveLength(2);
    for (const f of [...byForm("OUD_OIL"), ...byForm("OUD_WOOD")]) expect(f.origin, f.slug).toBeTruthy();
    expect(new Set(byForm("OUD_OIL").map((f) => f.origin))).toEqual(new Set(byForm("OUD_WOOD").map((f) => f.origin)));
  });

  it("gives every product but the burners a sample", () => {
    for (const f of fragrances) {
      const samples = f.variants.filter((v) => v.sample);
      expect(samples, f.slug).toHaveLength(f.form === "MABKHARA" ? 0 : 1);
    }
  });

  it("prices oud in line with UAE oud houses", () => {
    for (const f of byForm("OUD_OIL")) {
      const p = aed(f.variants.find((v) => v.label === "3 ml")!.priceFils);
      expect(p, f.slug).toBeGreaterThanOrEqual(350);
      expect(p, f.slug).toBeLessThanOrEqual(900);
      expect(f.variants.map((v) => v.label).sort()).toEqual(["12 ml", "2 ml", "3 ml", "6 ml"].sort());
    }
    for (const f of byForm("OUD_WOOD")) {
      const p = aed(f.variants.find((v) => v.label === "12 g")!.priceFils);
      expect(p, f.slug).toBeGreaterThanOrEqual(300);
      expect(p, f.slug).toBeLessThanOrEqual(1200);
      expect(f.variants.some((v) => v.label === "24 g"), f.slug).toBe(true);
    }
    for (const f of byForm("MABKHARA")) {
      const p = aed(f.variants[0].priceFils);
      expect(p, f.slug).toBeGreaterThanOrEqual(180);
      expect(p, f.slug).toBeLessThanOrEqual(650);
    }
  });
});

describe("the seed validator", () => {
  const perfume = fragrances.find((f) => f.form === "EDP")!.slug;
  const oil = byForm("OUD_OIL")[0].slug;
  const burner = byForm("MABKHARA")[0].slug;

  it.each(["family", "structure", "intensity", "wear"] as const)("rejects a non-burner without %s", (key) => {
    expect(withChange(perfume, (f) => ({ ...f, [key]: null }))).toThrow(new RegExp(`${key} is required`));
    expect(withChange(oil, (f) => ({ ...f, [key]: null }))).toThrow(new RegExp(`${key} is required`));
  });

  it("rejects a burner that claims a scent", () => {
    expect(withChange(burner, (f) => ({ ...f, family: "WOODY" }))).toThrow(/MABKHARA has no family/);
    expect(withChange(burner, (f) => ({ ...f, notes: [{ noteId: "note-agarwood", tier: "CHORD", weight: 1 }] }))).toThrow(/no notes/);
  });

  it("requires an origin on oud oil and oud wood, and only there", () => {
    expect(withChange(oil, (f) => ({ ...f, origin: undefined }))).toThrow(/needs an origin/);
    expect(withChange(perfume, (f) => ({ ...f, origin: "Cambodia" }))).toThrow(/only oud oil and oud wood/);
    expect(withChange(oil, (f) => ({ ...f, origin: "Atlantis" }))).toThrow(/missing from messages/);
  });

  it("requires one sample of the right size, cheaper than any full size", () => {
    expect(withChange(perfume, (f) => ({ ...f, variants: f.variants.filter((v) => !v.sample) }))).toThrow(/exactly one sample/);
    expect(
      withChange(perfume, (f) => ({ ...f, variants: f.variants.map((v) => (v.sample ? { ...v, label: "5 ml" } : v)) })),
    ).toThrow(/sample must be 2 ml/);
    expect(
      withChange(perfume, (f) => ({ ...f, variants: f.variants.map((v) => (v.sample ? { ...v, priceFils: 999_999_00 } : v)) })),
    ).toThrow(/cost less/);
    expect(
      withChange(burner, (f) => ({ ...f, variants: [...f.variants, { label: "each", priceFils: 100, sku: "X-1", stock: 1, sample: true }] })),
    ).toThrow(/burner has no sample/);
  });

  it("sells liquids in ml, solids in g, and nothing in tolas", () => {
    expect(withChange(oil, (f) => ({ ...f, variants: f.variants.map((v, i) => (i === 0 ? { ...v, label: "12 g" } : v)) }))).toThrow(
      /must be sold in ml/,
    );
    expect(withChange(oil, (f) => ({ ...f, variants: f.variants.map((v, i) => (i === 0 ? { ...v, label: "1 tola" } : v)) }))).toThrow();
  });
});
