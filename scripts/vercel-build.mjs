#!/usr/bin/env node
// Vercel build. Every build runs the content check, the Prisma client and the
// Next build. Only builds allowed to (see migrate-decision.mjs) migrate and
// seed the database: production, and previews whose environment sets
// MIGRATE_ON_BUILD=1 because their DATABASE_URL is the development branch.
import { execSync } from "node:child_process";
import { migrateDecision } from "./migrate-decision.mjs";

const run = (command) => execSync(command, { stdio: "inherit" });

run("npm run check:content");
run("npx prisma generate");

const { migrate, reason } = migrateDecision(process.env);
if (migrate) {
  console.log(`vercel-build: ${reason}, running prisma migrate deploy and seed`);
  run("npx prisma migrate deploy");
  run("npx prisma db seed");
} else {
  console.log(`vercel-build: ${reason}, skipping prisma migrate deploy and seed`);
}

run("npx next build");
