import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getAdminStatus } from "./admin-status";
import { createTestDb } from "./test-db";

let ctx: Awaited<ReturnType<typeof createTestDb>>;
const now = new Date("2026-12-18T09:00:00Z");

beforeAll(async () => {
  ctx = await createTestDb();
});
afterAll(async () => {
  await ctx.close();
});

describe("getAdminStatus", () => {
  it("returns nothing without an admin", async () => {
    expect(await getAdminStatus(ctx.db, null, ["amazon"], now)).toBeNull();
  });
  it("shows no rate and a never-run source before anything happened", async () => {
    const s = await getAdminStatus(ctx.db, "a1", ["amazon"], now);
    expect(s?.rate).toBeNull();
    expect(s?.sources[0]).toMatchObject({ source: "amazon", lastRunAt: null, stale: true });
  });
  it("warns when the rate is from an earlier day", async () => {
    await ctx.db.fxRate.create({ data: { date: "2026-12-17", egpPerUsd: 50 } });
    const s = await getAdminStatus(ctx.db, "a1", ["amazon"], now);
    expect(s?.rate?.fromYesterday).toBe(true);
  });
  it("marks a source silent for over 26 hours as stale and shows a failed run's error", async () => {
    await ctx.db.importRun.create({ data: { source: "amazon", kind: "full", status: "failed", error: "blocked", startedAt: new Date("2026-12-16T00:00:00Z") } });
    const s = await getAdminStatus(ctx.db, "a1", ["amazon"], now);
    expect(s?.sources[0]).toMatchObject({ stale: true, error: "blocked" });
  });
  it("is fresh after a recent run", async () => {
    await ctx.db.importRun.create({ data: { source: "amazon", kind: "full", status: "ok", imported: 30, startedAt: new Date("2026-12-18T06:00:00Z") } });
    const s = await getAdminStatus(ctx.db, "a1", ["amazon"], now);
    expect(s?.refreshOverdue).toBe(false);
  });
});
