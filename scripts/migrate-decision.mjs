// Whether a Vercel build may migrate and seed its database, and why.
//
// Production always does. A preview does only when MIGRATE_ON_BUILD is
// exactly 1 and its DATABASE_URL points somewhere other than production
// (PRODUCTION_DB_HOST): previews get their own Neon branch, injected at
// deploy time. If the flag is set but that can't be confirmed, the build
// fails rather than skips, because the preview branch wasn't injected and the
// app would run against the wrong database. Anything else never touches the
// database.
//
// Reasons never include the connection string or the hosts.

/**
 * Neon serves each endpoint under two names, `ep-x.region...` and
 * `ep-x-pooler.region...`. They are the same database, so they must compare
 * equal: otherwise production's pooled URL would pass as "not production".
 */
export function normaliseHost(host) {
  const h = String(host).trim().toLowerCase().replace(/\.$/, "");
  const [first, ...rest] = h.split(".");
  return [first.replace(/-pooler$/, ""), ...rest].join(".");
}

function hostOf(url) {
  try {
    const { hostname } = new URL(url);
    return hostname ? normaliseHost(hostname) : null;
  } catch {
    return null;
  }
}

/** @returns {{ action: "migrate" | "skip" | "fail", reason: string }} */
export function migrateDecision(env) {
  const vercelEnv = env.VERCEL_ENV ?? "unset";
  if (vercelEnv === "production") {
    return { action: "migrate", reason: "VERCEL_ENV is production" };
  }
  if (env.MIGRATE_ON_BUILD !== "1") {
    const flag = env.MIGRATE_ON_BUILD === undefined ? "unset" : JSON.stringify(env.MIGRATE_ON_BUILD);
    return { action: "skip", reason: `VERCEL_ENV is ${vercelEnv} and MIGRATE_ON_BUILD is ${flag}` };
  }

  const fail = (why) => ({
    action: "fail",
    reason: `VERCEL_ENV is ${vercelEnv} and MIGRATE_ON_BUILD is 1, but ${why}. The preview database branch was not injected; refusing to build against what may be production.`,
  });
  if (!env.PRODUCTION_DB_HOST || !env.PRODUCTION_DB_HOST.trim()) return fail("PRODUCTION_DB_HOST is not set");
  const host = hostOf(env.DATABASE_URL);
  if (!host) return fail("DATABASE_URL is missing or has no host");
  if (host === normaliseHost(env.PRODUCTION_DB_HOST)) return fail("DATABASE_URL points at the production host");
  return { action: "migrate", reason: `VERCEL_ENV is ${vercelEnv}, MIGRATE_ON_BUILD is 1 and DATABASE_URL is not the production host` };
}
