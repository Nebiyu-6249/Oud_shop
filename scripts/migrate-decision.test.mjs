import { describe, expect, it } from "vitest";
import { migrateDecision, normaliseHost } from "./migrate-decision.mjs";

const PROD = "ep-prod-123.eu-central-1.aws.neon.tech";
const prodUrl = `postgresql://owner:s3cret@${PROD}/neondb?sslmode=require`;
const prodPooled = `postgresql://owner:s3cret@ep-prod-123-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require`;
const branchUrl = "postgresql://owner:s3cret@ep-preview-456-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require";
const preview = (extra) => ({ VERCEL_ENV: "preview", ...extra });

describe("migrateDecision", () => {
  it("migrates production builds", () => {
    expect(migrateDecision({ VERCEL_ENV: "production", DATABASE_URL: prodUrl })).toEqual({ action: "migrate", reason: "VERCEL_ENV is production" });
  });

  it("migrates a preview whose database is its own branch", () => {
    const d = migrateDecision(preview({ MIGRATE_ON_BUILD: "1", PRODUCTION_DB_HOST: PROD, DATABASE_URL: branchUrl }));
    expect(d.action).toBe("migrate");
  });

  it("skips a preview without MIGRATE_ON_BUILD exactly 1, whatever its database", () => {
    for (const flag of [undefined, "", "0", "true", "yes", " 1"]) {
      expect(migrateDecision(preview({ MIGRATE_ON_BUILD: flag, PRODUCTION_DB_HOST: PROD, DATABASE_URL: prodUrl })).action).toBe("skip");
    }
    expect(migrateDecision({ VERCEL_ENV: "development" })).toEqual({
      action: "skip",
      reason: "VERCEL_ENV is development and MIGRATE_ON_BUILD is unset",
    });
    expect(migrateDecision({}).action).toBe("skip");
  });

  it("fails a preview set to migrate whose DATABASE_URL is production's", () => {
    expect(migrateDecision(preview({ MIGRATE_ON_BUILD: "1", PRODUCTION_DB_HOST: PROD, DATABASE_URL: prodUrl })).action).toBe("fail");
  });

  it("treats production's pooled host, case and a trailing dot as production too", () => {
    expect(migrateDecision(preview({ MIGRATE_ON_BUILD: "1", PRODUCTION_DB_HOST: PROD, DATABASE_URL: prodPooled })).action).toBe("fail");
    expect(migrateDecision(preview({ MIGRATE_ON_BUILD: "1", PRODUCTION_DB_HOST: `${PROD.toUpperCase()}.`, DATABASE_URL: prodUrl })).action).toBe("fail");
    expect(normaliseHost("EP-X-POOLER.region.neon.tech.")).toBe("ep-x.region.neon.tech");
  });

  it("fails when the migrations' connection string is production's, even if DATABASE_URL is the branch", () => {
    // prisma.config.ts migrates through DIRECT_URL, then DATABASE_URL_UNPOOLED, then DATABASE_URL
    for (const key of ["DATABASE_URL_UNPOOLED", "DIRECT_URL"]) {
      const d = migrateDecision(preview({ MIGRATE_ON_BUILD: "1", PRODUCTION_DB_HOST: PROD, DATABASE_URL: branchUrl, [key]: prodUrl }));
      expect(d).toMatchObject({ action: "fail" });
      expect(d.reason).toContain(`${key} points at the production host`);
    }
    const branchDirect = branchUrl.replace("-pooler", "");
    expect(migrateDecision(preview({ MIGRATE_ON_BUILD: "1", PRODUCTION_DB_HOST: PROD, DATABASE_URL: branchUrl, DATABASE_URL_UNPOOLED: branchDirect })).action).toBe("migrate");
    expect(migrateDecision(preview({ MIGRATE_ON_BUILD: "1", PRODUCTION_DB_HOST: PROD, DATABASE_URL: branchUrl, DIRECT_URL: "nonsense" })).action).toBe("fail");
  });

  it("fails a preview set to migrate when PRODUCTION_DB_HOST is missing or blank", () => {
    for (const host of [undefined, "", "  "]) {
      const d = migrateDecision(preview({ MIGRATE_ON_BUILD: "1", PRODUCTION_DB_HOST: host, DATABASE_URL: branchUrl }));
      expect(d.action).toBe("fail");
      expect(d.reason).toContain("PRODUCTION_DB_HOST is not set");
    }
  });

  it("fails a preview set to migrate when DATABASE_URL is missing or unreadable", () => {
    for (const url of [undefined, "", "not a url"]) {
      expect(migrateDecision(preview({ MIGRATE_ON_BUILD: "1", PRODUCTION_DB_HOST: PROD, DATABASE_URL: url })).action).toBe("fail");
    }
  });

  it("never puts the connection string, its password or a host in a reason", () => {
    const cases = [
      preview({ MIGRATE_ON_BUILD: "1", PRODUCTION_DB_HOST: PROD, DATABASE_URL: prodUrl }),
      preview({ MIGRATE_ON_BUILD: "1", PRODUCTION_DB_HOST: PROD, DATABASE_URL: branchUrl }),
      preview({ MIGRATE_ON_BUILD: "1", DATABASE_URL: branchUrl }),
      preview({ MIGRATE_ON_BUILD: "1", PRODUCTION_DB_HOST: PROD, DATABASE_URL: branchUrl, DATABASE_URL_UNPOOLED: prodUrl }),
      { VERCEL_ENV: "production", DATABASE_URL: prodUrl },
    ];
    for (const env of cases) {
      const { reason } = migrateDecision(env);
      for (const secret of ["s3cret", "postgresql://", "ep-prod", "ep-preview", "neon.tech"]) expect(reason).not.toContain(secret);
    }
  });
});
