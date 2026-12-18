import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PrismaPGlite } from "pglite-prisma-adapter";
import { PrismaClient } from "@/generated/prisma/client";

export async function createTestDb() {
  const pg = new PGlite();
  const sql = readFileSync(
    path.resolve(process.cwd(), "prisma/migrations/0001_init/migration.sql"),
    "utf8",
  );
  await pg.exec(sql);
  const db = new PrismaClient({ adapter: new PrismaPGlite(pg) });
  return { db, close: async () => { await db.$disconnect(); await pg.close(); } };
}
