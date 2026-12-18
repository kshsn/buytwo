import type { PrismaClient } from "@/generated/prisma/client";
import type { Alert } from "./alerts";

const MAX_RATE_JUMP = 0.25; // a bigger day-to-day move is treated as a bad feed

export type RateProvider = () => Promise<number>;

// Default provider: a free public USD rates feed. It sits behind RateProvider
// so it can be swapped by changing only this function.
export function makeHttpRateProvider(url = "https://open.er-api.com/v6/latest/USD", fetcher: typeof fetch = fetch): RateProvider {
  return async () => {
    const res = await fetcher(url, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error(`rate service returned ${res.status}`);
    const json = (await res.json()) as { rates?: { EGP?: unknown } };
    return Number(json.rates?.EGP);
  };
}

export function cairoDate(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(now); // YYYY-MM-DD
}

export async function getLatestRate(db: PrismaClient): Promise<{ egpPerUsd: number; date: string } | null> {
  const r = await db.fxRate.findFirst({ orderBy: { date: "desc" } });
  return r ? { egpPerUsd: Number(r.egpPerUsd), date: r.date } : null;
}

// Fetches today's rate. On any failure (error, empty, non-numeric) the previous
// stored rate stays in force and the admin is alerted.
export async function refreshRate(db: PrismaClient, provider: RateProvider, alert: Alert, now = new Date()) {
  const date = cairoDate(now);
  try {
    const value = await provider();
    if (!Number.isFinite(value) || value <= 0) throw new Error(`rate response was not a valid number (${String(value)})`);
    const last = await getLatestRate(db);
    if (last && Math.abs(value - last.egpPerUsd) / last.egpPerUsd > MAX_RATE_JUMP) {
      throw new Error(`rate ${value} differs from the last rate ${last.egpPerUsd} by more than ${MAX_RATE_JUMP * 100}%, so it was not used`);
    }
    await db.fxRate.upsert({ where: { date }, create: { date, egpPerUsd: value }, update: { egpPerUsd: value, fetchedAt: now } });
    await db.importRun.create({ data: { source: "fx-rate", kind: "rate", status: "ok", startedAt: now, finishedAt: new Date(), imported: 1 } });
    return { ok: true as const, rate: value, date };
  } catch (e) {
    const error = (e instanceof Error && e.message) || "rate fetch failed (no error message)";
    await db.importRun.create({ data: { source: "fx-rate", kind: "rate", status: "failed", startedAt: now, finishedAt: new Date(), error } });
    const last = await getLatestRate(db);
    try {
      await alert("Exchange rate not updated", `${error}. ${last ? `Still using the rate from ${last.date} (${last.egpPerUsd}).` : "No rate stored yet."}`);
    } catch (alertError) {
      console.error("alert could not be sent", alertError);
    }
    return { ok: false as const, error, usingRate: last };
  }
}
