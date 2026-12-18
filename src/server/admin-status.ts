import type { PrismaClient } from "@/generated/prisma/client";
import { cairoDate } from "./rates";

const STALE_MS = 26 * 3_600_000;

export type SourceHealth = {
  source: string; lastRunAt: Date | null; status: string | null; imported: number; error: string | null; stale: boolean;
};

export type AdminStatus = {
  rate: { egpPerUsd: number; date: string; fromYesterday: boolean } | null;
  lastRefreshAt: Date | null;
  refreshOverdue: boolean;
  sources: SourceHealth[];
};

// Read-only: opening the panel never starts a refresh.
export async function getAdminStatus(db: PrismaClient, adminId: string | null, sources: string[], now = new Date()): Promise<AdminStatus | null> {
  if (!adminId) return null;
  const rate = await db.fxRate.findFirst({ orderBy: { date: "desc" } });
  const runs = await db.importRun.findMany({ orderBy: { startedAt: "desc" }, take: 200 });
  const lastRefreshAt = runs[0]?.startedAt ?? null;
  const rows: SourceHealth[] = sources.map((source) => {
    const last = runs.find((r) => r.source === source);
    return {
      source, lastRunAt: last?.startedAt ?? null, status: last?.status ?? null, imported: last?.imported ?? 0,
      error: last?.status === "failed" ? last.error : null,
      stale: !last || now.getTime() - last.startedAt.getTime() > STALE_MS,
    };
  });
  return {
    rate: rate ? { egpPerUsd: Number(rate.egpPerUsd), date: rate.date, fromYesterday: rate.date !== cairoDate(now) } : null,
    lastRefreshAt,
    refreshOverdue: !lastRefreshAt || now.getTime() - lastRefreshAt.getTime() > STALE_MS,
    sources: rows,
  };
}
