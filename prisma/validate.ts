// The catalogue's rules, checked before anything is written to the database.
// Pure: takes the seed data and the message files, throws on the first
// broken rule with the product and the rule in the message.

import { parseFlaconParams } from "../src/lib/flacon";
import { parsePalette } from "../src/lib/palette";
import { hasBotanical } from "../src/components/flacon/botanicals";
import { parseVariantLabel } from "../src/lib/units";
import type { SeedFragrance, SeedNote, SeedRealm } from "./seed-data";

type Messages = { Subfamily: Record<string, string>; Origin?: Record<string, string> };

/** The sample size for each form; burners have none. */
export const SAMPLE_LABEL: Record<SeedFragrance["form"], string | null> = {
  OUD_OIL: "2 ml",
  ATTAR: "2 ml",
  EDP: "2 ml",
  EXTRAIT: "2 ml",
  BAKHOOR: "6 g",
  OUD_WOOD: "6 g",
  MABKHARA: null,
};

/** Liquids are sold by volume, solids by weight, burners by the piece. */
const UNIT: Record<SeedFragrance["form"], "ml" | "g" | "each"> = {
  OUD_OIL: "ml",
  ATTAR: "ml",
  EDP: "ml",
  EXTRAIT: "ml",
  BAKHOOR: "g",
  OUD_WOOD: "g",
  MABKHARA: "each",
};

export function validateCatalogue(
  data: { realms: SeedRealm[]; notes: SeedNote[]; fragrances: SeedFragrance[] },
  messages: Messages[],
) {
  const { realms, notes, fragrances } = data;
  const noteIds = new Set(notes.map((n) => n.id));
  const realmSlugs = new Set(realms.map((r) => r.slug));

  for (const r of realms) {
    parsePalette(r.palette);
    if (!r.taglineEn.trim() || !r.taglineAr.trim()) throw new Error(`realm ${r.slug}: needs a tagline in both languages`);
    const forms = fragrances.filter((f) => f.realmSlug === r.slug).map((f) => f.form);
    const ok =
      forms.filter((f) => f === "EDP" || f === "EXTRAIT").length === 1 && forms.includes("ATTAR") && forms.includes("BAKHOOR");
    if (!ok) throw new Error(`realm ${r.slug}: needs one EDP or extrait, one attar, one bakhoor`);
  }
  for (const n of notes) {
    if (!hasBotanical(n.ornamentKey)) throw new Error(`note ${n.id}: no drawing for ${n.ornamentKey}`);
  }

  const slugs = new Set<string>();
  const skus = new Set<string>();
  for (const f of fragrances) {
    const where = `fragrance ${f.slug}`;
    if (slugs.has(f.slug)) throw new Error(`${where}: duplicate slug`);
    slugs.add(f.slug);
    if (!realmSlugs.has(f.realmSlug)) throw new Error(`${where}: unknown realm ${f.realmSlug}`);

    // a burner is not a scent; everything else must say what it smells like
    const burner = f.form === "MABKHARA";
    const profile = { family: f.family, structure: f.structure, intensity: f.intensity, wear: f.wear };
    for (const [key, value] of Object.entries(profile)) {
      if (!burner && value === null) throw new Error(`${where}: ${key} is required (only a MABKHARA may leave it empty)`);
      if (burner && value !== null) throw new Error(`${where}: a MABKHARA has no ${key}`);
    }
    if (f.intensity !== null && (!Number.isInteger(f.intensity) || f.intensity < 1 || f.intensity > 5)) {
      throw new Error(`${where}: intensity must be 1 to 5`);
    }
    if (burner && f.notes.length > 0) throw new Error(`${where}: a MABKHARA has no notes`);

    // oud oil and oud wood say where the agarwood grew; nothing else does
    const needsOrigin = f.form === "OUD_OIL" || f.form === "OUD_WOOD";
    if (needsOrigin && !f.origin) throw new Error(`${where}: ${f.form} needs an origin`);
    if (!needsOrigin && f.origin) throw new Error(`${where}: only oud oil and oud wood carry an origin`);

    const params = parseFlaconParams(f.flaconParams);
    if (!hasBotanical(params.ornament)) throw new Error(`${where}: no drawing for ${params.ornament}`);
    if ((params.kind === "chest") !== (f.form === "OUD_WOOD")) throw new Error(`${where}: oud wood, and only oud wood, is drawn in its box`);
    if ((params.kind === "mabkhara") !== burner) throw new Error(`${where}: a MABKHARA, and only a MABKHARA, is drawn as a burner`);

    for (const m of messages) {
      if (!m.Subfamily[f.subfamily]) throw new Error(`${where}: subfamily ${f.subfamily} missing from messages`);
      if (f.origin && !m.Origin?.[f.origin]) throw new Error(`${where}: origin ${f.origin} missing from messages`);
    }

    if (f.variants.length === 0) throw new Error(`${where}: needs at least one variant`);
    for (const v of f.variants) {
      if (skus.has(v.sku)) throw new Error(`${where}: duplicate sku ${v.sku}`);
      skus.add(v.sku);
      if (!Number.isInteger(v.priceFils) || v.priceFils <= 0) throw new Error(`${where}: bad price on ${v.sku}`);
      if (!Number.isInteger(v.stock) || v.stock < 0) throw new Error(`${where}: bad stock on ${v.sku}`);
      const size = parseVariantLabel(v.label);
      if (size.unit !== UNIT[f.form]) throw new Error(`${where}: ${v.sku} must be sold in ${UNIT[f.form]}`);
    }
    // one sample, of the house's sample size, cheaper than any full size
    const samples = f.variants.filter((v) => v.sample);
    const sampleLabel = SAMPLE_LABEL[f.form];
    if (sampleLabel === null) {
      if (samples.length) throw new Error(`${where}: a burner has no sample`);
    } else {
      if (samples.length !== 1) throw new Error(`${where}: needs exactly one sample variant`);
      if (samples[0].label !== sampleLabel) throw new Error(`${where}: the sample must be ${sampleLabel}`);
      const cheapestFull = Math.min(...f.variants.filter((v) => !v.sample).map((v) => v.priceFils));
      if (samples[0].priceFils >= cheapestFull) throw new Error(`${where}: the sample must cost less than any full size`);
    }

    for (const n of f.notes) {
      if (!noteIds.has(n.noteId)) throw new Error(`${where}: unknown note ${n.noteId}`);
      if (![1, 2, 3].includes(n.weight)) throw new Error(`${where}: weight must be 1 to 3`);
      if ((n.tier === "CHORD") !== (f.structure === "CHORD")) {
        throw new Error(`${where}: ${f.structure} structure cannot use tier ${n.tier}`);
      }
    }
  }
}
