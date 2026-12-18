import type { PrismaClient } from "@/generated/prisma/client";
import type { Alert } from "./alerts";
import { runImport, type ImportResult, type Importer } from "./importer";
import { refreshRate, type RateProvider } from "./rates";

export type RefreshDeps = {
  provider: RateProvider;
  importers: Importer[];
  alert: Alert;
  storeImage: (url: string) => Promise<string | null>;
  blocked: string[];
  now?: () => Date;
};

// Morning job: today's rate first, then prices and stock from every source.
// A failing source never stops the others. Running it twice in a day is safe:
// the rate is stored once per day and price history only records real changes.
export async function runMorningRefresh(db: PrismaClient, deps: RefreshDeps) {
  const now = deps.now?.() ?? new Date();
  const rate = await refreshRate(db, deps.provider, deps.alert, now);
  const imports: Record<string, ImportResult> = {};
  for (const importer of deps.importers) {
    imports[importer.source] = await runImport(db, importer, { alert: deps.alert, storeImage: deps.storeImage, blocked: deps.blocked, now: deps.now });
  }
  return { rate, imports };
}
