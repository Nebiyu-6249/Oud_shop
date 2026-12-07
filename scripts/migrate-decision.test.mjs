import { describe, expect, it } from "vitest";
import { migrateDecision } from "./migrate-decision.mjs";

describe("migrateDecision", () => {
  it("migrates production builds", () => {
    expect(migrateDecision({ VERCEL_ENV: "production" })).toEqual({ migrate: true, reason: "VERCEL_ENV is production" });
  });

  it("migrates a preview only when MIGRATE_ON_BUILD is exactly 1", () => {
    expect(migrateDecision({ VERCEL_ENV: "preview", MIGRATE_ON_BUILD: "1" }).migrate).toBe(true);
    for (const flag of [undefined, "", "0", "true", "yes", " 1"]) {
      expect(migrateDecision({ VERCEL_ENV: "preview", MIGRATE_ON_BUILD: flag }).migrate).toBe(false);
    }
  });

  it("never migrates otherwise, and says why", () => {
    expect(migrateDecision({ VERCEL_ENV: "development" })).toEqual({
      migrate: false,
      reason: "VERCEL_ENV is development and MIGRATE_ON_BUILD is unset",
    });
    expect(migrateDecision({}).migrate).toBe(false);
  });
});
