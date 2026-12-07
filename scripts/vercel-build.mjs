#!/usr/bin/env node
// Vercel build. Every build runs the content check, the Prisma client and the
// Next build. Only builds allowed to (see migrate-decision.mjs) migrate and
// seed the database: production, and previews with MIGRATE_ON_BUILD=1 whose
// connection strings all point at their own Neon branch, not production's
// host. A preview set to migrate that can't show that fails here, before
// anything touches a database. The connection string is never printed.
import { execSync } from "node:child_process";
import { migrateDecision } from "./migrate-decision.mjs";

const run = (command) => execSync(command, { stdio: "inherit" });

const { action, reason } = migrateDecision(process.env);
if (action === "fail") {
  console.error(`vercel-build: ${reason}`);
  process.exit(1);
}

run("npm run check:content");
run("npx prisma generate");

if (action === "migrate") {
  console.log(`vercel-build: ${reason}, running prisma migrate deploy and seed`);
  run("npx prisma migrate deploy");
  run("npx prisma db seed");
} else {
  console.log(`vercel-build: ${reason}, skipping prisma migrate deploy and seed`);
}

run("npx next build");
