// Whether a Vercel build may migrate and seed its database, and why.
//
// Production always does. A preview does only when its environment says so
// with MIGRATE_ON_BUILD=1, which is set for the Preview environment alone,
// where DATABASE_URL is the Neon development branch. Anything else (a preview
// without the flag, a development build, a local build) never touches the
// database, because it may be pointed at production's.

/** @returns {{ migrate: boolean, reason: string }} */
export function migrateDecision(env) {
  const vercelEnv = env.VERCEL_ENV ?? "unset";
  if (vercelEnv === "production") {
    return { migrate: true, reason: "VERCEL_ENV is production" };
  }
  if (env.MIGRATE_ON_BUILD === "1") {
    return { migrate: true, reason: `MIGRATE_ON_BUILD is 1 (VERCEL_ENV is ${vercelEnv})` };
  }
  return {
    migrate: false,
    reason: `VERCEL_ENV is ${vercelEnv} and MIGRATE_ON_BUILD is ${env.MIGRATE_ON_BUILD === undefined ? "unset" : JSON.stringify(env.MIGRATE_ON_BUILD)}`,
  };
}
