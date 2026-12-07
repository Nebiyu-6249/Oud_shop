// Variant labels are stored as "50 ml" or "60 g"; the unit is translated here.
// Sizes are metric only: UAE rules have required metric units for perfume and
// oud since 2020 (the old tola is explained on the rituals page, never sold).
// A burner has no size: its one variant is labelled "each".

export type VariantSize = { amount: number; unit: "ml" | "g" } | { amount: 1; unit: "each" };

export function parseVariantLabel(label: string): VariantSize {
  if (label === "each") return { amount: 1, unit: "each" };
  const m = /^(\d+) (ml|g)$/.exec(label);
  if (!m) throw new Error(`variant label must look like "50 ml", "60 g" or "each", got "${label}"`);
  return { amount: Number(m[1]), unit: m[2] as "ml" | "g" };
}

const UNITS: Record<string, Record<"ml" | "g", string>> = {
  en: { ml: "ml", g: "g" },
  ar: { ml: "مل", g: "غ" },
};

const EACH: Record<string, string> = { en: "Single piece", ar: "قطعة واحدة" };

export function formatVariantLabel(label: string, locale: string): string {
  const size = parseVariantLabel(label);
  if (size.unit === "each") return EACH[locale] ?? EACH.en;
  const n = new Intl.NumberFormat(locale === "ar" ? "ar-AE" : "en-AE").format(size.amount);
  return `${n} ${(UNITS[locale] ?? UNITS.en)[size.unit]}`;
}
