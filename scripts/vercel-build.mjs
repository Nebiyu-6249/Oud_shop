#!/usr/bin/env node
// Vercel build. Every build runs the content check, the Prisma client and the
// Next build. Only production builds touch the database: preview and
// development builds share its connection string, so they must not migrate or
// seed it.
import { execSync } from "node:child_process";

const run = (command) => execSync(command, { stdio: "inherit" });

run("npm run check:content");
run("npx prisma generate");

const env = process.env.VERCEL_ENV ?? "unset";
if (env === "production") {
  run("npx prisma migrate deploy");
  run("npx prisma db seed");
} else {
  console.log(`vercel-build: VERCEL_ENV is ${env}, skipping prisma migrate deploy and seed (production only)`);
}

run("npx next build");
