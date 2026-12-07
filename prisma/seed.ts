// Idempotent seed: safe to run repeatedly against the same database.
import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import en from "../messages/en.json";
import ar from "../messages/ar.json";
import { fragrances, notes, realms } from "./seed-data";
import { validateCatalogue } from "./validate";

config({ path: ".env.local", quiet: true });

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function main() {
  validateCatalogue({ realms, notes, fragrances }, [en, ar]);

  for (const n of notes) {
    await db.note.upsert({ where: { id: n.id }, create: n, update: n });
  }

  const realmIds = new Map<string, string>();
  for (const r of realms) {
    const row = await db.realm.upsert({ where: { slug: r.slug }, create: r, update: r });
    realmIds.set(r.slug, row.id);
  }

  for (const { variants, notes: fNotes, realmSlug, ...f } of fragrances) {
    const data = { ...f, realmId: realmIds.get(realmSlug)! };
    const row = await db.fragrance.upsert({ where: { slug: f.slug }, create: data, update: data });

    for (const v of variants) {
      // Stock is only set on first insert so a reseed never resets live stock.
      await db.variant.upsert({
        where: { sku: v.sku },
        create: { ...v, fragranceId: row.id },
        update: { label: v.label, priceFils: v.priceFils, sample: v.sample ?? false, fragranceId: row.id },
      });
    }

    await db.fragranceNote.deleteMany({ where: { fragranceId: row.id } });
    await db.fragranceNote.createMany({
      data: fNotes.map((n) => ({ ...n, fragranceId: row.id })),
    });
  }

  console.log(`Seeded ${realms.length} realm(s), ${fragrances.length} fragrance(s), ${notes.length} notes.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
