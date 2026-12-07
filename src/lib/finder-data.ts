import "server-only";
import { getTranslations } from "next-intl/server";
import type { AstrolabeLabels } from "@/components/astrolabe/model";
import type { FinderFragrance } from "@/components/astrolabe/finder";
import { getRealms } from "./catalog";
import { WHEEL } from "./finder";
import { inscription } from "@/components/astrolabe/inscription";

const ROMAN = ["I", "II", "III", "IV", "V"];
/** On Arabic instruments numbers were engraved as abjad letters. */
const ABJAD = ["ا", "ب", "ج", "د", "ه"];

export async function getFinderData(locale: string) {
  const [realms, tFamily, tForm, tFinder] = await Promise.all([
    getRealms(),
    getTranslations("Family"),
    getTranslations("Form"),
    getTranslations("Finder"),
  ]);
  const ar = locale === "ar";
  let mark = 0;
  const fragrances: FinderFragrance[] = [];
  for (const r of realms) {
    for (const f of r.fragrances) {
      // a burner is not a scent: the astrolabe only points at what can be smelled
      if (f.family === null || f.wear === null || f.intensity === null) continue;
      fragrances.push({
        slug: f.slug,
        family: f.family,
        wear: f.wear,
        intensity: f.intensity,
        realmSlug: r.slug,
        name: ar ? f.nameAr : f.nameEn,
        realmName: ar ? r.nameAr : r.nameEn,
        formLabel: tForm(f.form),
        fromFils: f.fromFils,
        sample: f.sample,
        flaconParams: f.flaconParams,
        mark: mark++,
      });
    }
  }
  const labels: AstrolabeLabels = {
    families: WHEEL.map((f) => tFamily(f)),
    wear: [tFinder("wearDay"), tFinder("wearAny"), tFinder("wearNight")],
    wearSymbols: ["day", "any", "night"],
    intensities: ar ? ABJAD : ROMAN,
    inscription: inscription(realms.map((r) => r.nameAr)),
  };
  return { fragrances, labels };
}
