import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { loadConfig } from "@/lib/config";

const globalForDb = globalThis as unknown as { prisma?: PrismaClient };

export function getDb(): PrismaClient {
  if (!globalForDb.prisma) {
    const cfg = loadConfig();
    const adapter = new PrismaPg({ connectionString: cfg.DATABASE_URL, ...(cfg.DB_POOL_MAX ? { max: cfg.DB_POOL_MAX } : {}) });
    globalForDb.prisma = new PrismaClient({ adapter });
  }
  return globalForDb.prisma;
}
