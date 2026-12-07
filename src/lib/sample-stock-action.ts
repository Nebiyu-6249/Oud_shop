"use server";

import { db } from "./db";

/**
 * Live stock for the samples "Try all three" is about to add. Takes only
 * sample variant ids, at most a handful, and returns their stock and nothing
 * else: it is callable from any browser.
 */
export async function sampleStock(ids: unknown): Promise<Record<string, number>> {
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 3 || !ids.every((id) => typeof id === "string" && id.length <= 64)) {
    return {};
  }
  const rows = await db.variant.findMany({
    where: { id: { in: ids as string[] }, sample: true },
    select: { id: true, stock: true },
  });
  return Object.fromEntries(rows.map((r) => [r.id, r.stock]));
}
