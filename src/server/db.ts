import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { loadConfig } from "@/lib/config";

const globalForDb = globalThis as unknown as { prisma?: PrismaClient };

export function getDb(): PrismaClient {
  if (!globalForDb.prisma) {
    const adapter = new PrismaPg({ connectionString: loadConfig().DATABASE_URL });
    globalForDb.prisma = new PrismaClient({ adapter });
  }
  return globalForDb.prisma;
}
