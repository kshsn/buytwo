import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { PrismaPGlite } from "pglite-prisma-adapter";
import { PrismaClient } from "../src/generated/prisma/client";
import { createAdmin } from "../src/server/admin";
import { upsertProduct } from "../src/server/catalog";

const DB_PORT = 5545;

// Throwaway database for the e2e run: applies every migration, seeds a few products and one admin,
// then serves Postgres on a local port until Playwright stops it. Run by playwright.config.ts.
async function main() {
  const pg = new PGlite();
  const root = path.resolve("prisma/migrations");
  const dirs = readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  for (const d of dirs) await pg.exec(readFileSync(path.join(root, d, "migration.sql"), "utf8"));

  const db = new PrismaClient({ adapter: new PrismaPGlite(pg) });
  await db.fxRate.create({ data: { date: "2026-12-18", egpPerUsd: 50 } });
  const base = { source: "e2e", category: "women", priceEgp: 1000 };
  await upsertProduct(db, { ...base, sourceId: "E2EAAA0001", title: "فستان أحمر للسهرة" });
  await upsertProduct(db, { ...base, sourceId: "E2EBBB0002", title: "فستان أزرق مقاسات", sizes: ["M", "L"] });
  await upsertProduct(db, { ...base, sourceId: "E2EKID0003", title: "طقم أطفال شتوي", category: "kids", sizes: ["2-4y"] });
  const made = await createAdmin(db, "owner", "e2e-admin-password-123");
  if (!made.ok) throw new Error("could not create the e2e admin");

  const server = new PGLiteSocketServer({ db: pg, port: DB_PORT, host: "127.0.0.1" });
  await server.start();

  console.log("e2e database ready");
}

main().catch((e) => {
  console.error("e2e database failed", e);
  process.exit(1);
});
