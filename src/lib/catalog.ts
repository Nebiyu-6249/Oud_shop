import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { cache } from "react";
import { db } from "./db";
import { parseFlaconParams } from "./flacon";
import { parsePalette } from "./palette";

// Catalogue content changes only on deploy (the seed runs in the build), so it
// is cached. Stock is live and read per request.

export async function getFragranceSlugs(): Promise<string[]> {
  "use cache";
  cacheLife("days");
  cacheTag("catalog");
  const rows = await db.fragrance.findMany({ select: { slug: true }, orderBy: { slug: "asc" } });
  return rows.map((r) => r.slug);
}

export async function getFragrance(slug: string) {
  "use cache";
  cacheLife("days");
  cacheTag("catalog", `fragrance:${slug}`);
  const row = await db.fragrance.findUnique({
    where: { slug },
    include: {
      realm: true,
      variants: {
        select: { id: true, label: true, priceFils: true, sku: true },
        orderBy: { priceFils: "desc" },
      },
      notes: {
        include: { note: true },
        orderBy: [{ weight: "desc" }, { noteId: "asc" }],
      },
    },
  });
  if (!row) return null;
  return {
    ...row,
    flaconParams: parseFlaconParams(row.flaconParams),
    realm: { ...row.realm, palette: parsePalette(row.realm.palette) },
  };
}

export type FragranceDetail = NonNullable<Awaited<ReturnType<typeof getFragrance>>>;

/**
 * Live stock per variant id. Runs at request time inside a serverless function,
 * once per request however many parts of the page ask (the picker, the JSON-LD).
 */
export const getStock = cache(async (fragranceId: string): Promise<Record<string, number>> => {
  await connection();
  const rows = await db.variant.findMany({
    where: { fragranceId },
    select: { id: true, stock: true },
  });
  return Object.fromEntries(rows.map((r) => [r.id, r.stock]));
});

const cardSelect = {
  id: true,
  slug: true,
  nameEn: true,
  nameAr: true,
  form: true,
  family: true,
  wear: true,
  intensity: true,
  flaconParams: true,
  origin: true,
  variants: { select: { id: true, priceFils: true, sample: true } },
} as const;

type CardRow = {
  id: string;
  slug: string;
  nameEn: string;
  nameAr: string;
  form: FragranceDetail["form"];
  family: FragranceDetail["family"];
  wear: FragranceDetail["wear"];
  intensity: number | null;
  flaconParams: unknown;
  origin: string | null;
  variants: { id: string; priceFils: number; sample: boolean }[];
};

/** An oud house leads with oud: oil, then wood, then perfume, attar, bakhoor and the burners. */
export const FORM_ORDER = { OUD_OIL: 0, OUD_WOOD: 1, EXTRAIT: 2, EDP: 2, ATTAR: 3, BAKHOOR: 4, MABKHARA: 5 } as const;

function toCard(f: CardRow) {
  const full = f.variants.filter((v) => !v.sample);
  const sample = f.variants.find((v) => v.sample);
  return {
    id: f.id,
    slug: f.slug,
    nameEn: f.nameEn,
    nameAr: f.nameAr,
    form: f.form,
    family: f.family,
    wear: f.wear,
    intensity: f.intensity,
    flaconParams: parseFlaconParams(f.flaconParams),
    origin: f.origin,
    /** The cheapest full size: samples are offered beside it, not as its price. */
    fromFils: Math.min(...(full.length ? full : f.variants).map((v) => v.priceFils)),
    sample: sample ? { variantId: sample.id, priceFils: sample.priceFils } : null,
  };
}

export type FragranceCard = ReturnType<typeof toCard>;

export async function getRealms() {
  "use cache";
  cacheLife("days");
  cacheTag("catalog");
  const rows = await db.realm.findMany({
    orderBy: { sortOrder: "asc" },
    include: { fragrances: { select: cardSelect } },
  });
  return rows.map((r) => ({
    ...r,
    palette: parsePalette(r.palette),
    fragrances: r.fragrances.map(toCard).sort((a, b) => FORM_ORDER[a.form] - FORM_ORDER[b.form]),
  }));
}

export type RealmWithFragrances = Awaited<ReturnType<typeof getRealms>>[number];

/**
 * Every product, flat, in the house's featured order: oud oil first, then
 * wood, perfume, attar, bakhoor and burners, each in realm order.
 */
export async function getShopProducts() {
  "use cache";
  cacheLife("days");
  cacheTag("catalog");
  const realms = await getRealms();
  const all = realms.flatMap((r) =>
    r.fragrances.map((f) => ({
      ...f,
      realmSlug: r.slug,
      realmNameEn: r.nameEn,
      realmNameAr: r.nameAr,
      realmOrder: r.sortOrder,
      realmPalette: r.palette,
    })),
  );
  all.sort((a, b) => FORM_ORDER[a.form] - FORM_ORDER[b.form] || a.realmOrder - b.realmOrder);
  return all.map((f, featured) => ({ ...f, featured }));
}

export type ShopProductCard = Awaited<ReturnType<typeof getShopProducts>>[number];

export async function getRealm(slug: string) {
  const realms = await getRealms();
  return realms.find((r) => r.slug === slug) ?? null;
}

/** Everything the colour grade needs to follow navigation. */
export async function getGradeMap() {
  "use cache";
  cacheLife("days");
  cacheTag("catalog");
  const realms = await getRealms();
  const palettes: Record<string, ReturnType<typeof parsePalette>> = {};
  const fragranceRealm: Record<string, string> = {};
  /** In the realms' sort order, for the engraved bands. */
  const realmNamesAr: string[] = [];
  for (const r of realms) {
    palettes[r.slug] = r.palette;
    realmNamesAr.push(r.nameAr);
    for (const f of r.fragrances) fragranceRealm[f.slug] = r.slug;
  }
  return { palettes, fragranceRealm, realmNamesAr };
}

/** Every variant with what the cart needs to display it. Prices are display only. */
export async function getCartCatalog() {
  "use cache";
  cacheLife("days");
  cacheTag("catalog");
  const rows = await db.variant.findMany({
    select: {
      id: true,
      label: true,
      priceFils: true,
      sample: true,
      fragrance: { select: { slug: true, nameEn: true, nameAr: true, flaconParams: true } },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    label: r.label,
    priceFils: r.priceFils,
    sample: r.sample,
    slug: r.fragrance.slug,
    nameEn: r.fragrance.nameEn,
    nameAr: r.fragrance.nameAr,
    flaconParams: parseFlaconParams(r.fragrance.flaconParams),
  }));
}

export type CartCatalogEntry = Awaited<ReturnType<typeof getCartCatalog>>[number];
