import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PrismaPGlite } from "pglite-prisma-adapter";
import { PrismaClient } from "@/generated/prisma/client";

export async function createTestDb() {
  const pg = new PGlite();
  const root = path.resolve(process.cwd(), "prisma/migrations");
  const dirs = readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  for (const d of dirs) await pg.exec(readFileSync(path.join(root, d, "migration.sql"), "utf8"));
  const db = new PrismaClient({ adapter: new PrismaPGlite(pg) });
  return { db, close: async () => { await db.$disconnect(); await pg.close(); } };
}
