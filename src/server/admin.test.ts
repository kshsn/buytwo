import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAdmin, login } from "./admin";
import { createTestDb } from "./test-db";

let ctx: Awaited<ReturnType<typeof createTestDb>>;
const PASS = "correct-horse-battery";

beforeAll(async () => {
  ctx = await createTestDb();
  await createAdmin(ctx.db, "Owner", PASS);
});
afterAll(async () => {
  await ctx.close();
});

describe("createAdmin", () => {
  it("rejects a short password", async () => {
    expect(await createAdmin(ctx.db, "x", "short")).toEqual({ ok: false, error: "weak_password" });
  });
  it("rejects an empty username", async () => {
    expect(await createAdmin(ctx.db, "  ", PASS)).toEqual({ ok: false, error: "empty_username" });
  });
  it("does not create a duplicate username", async () => {
    expect(await createAdmin(ctx.db, "owner", PASS)).toEqual({ ok: false, error: "exists" });
  });
  it("stores a hash, never the password", async () => {
    const a = await ctx.db.admin.findFirstOrThrow();
    expect(a.passwordHash).not.toContain(PASS);
  });
});

describe("login", () => {
  it("accepts the right password", async () => {
    expect((await login(ctx.db, "owner", PASS)).ok).toBe(true);
  });
  it("rejects empty input", async () => {
    expect(await login(ctx.db, "", "")).toEqual({ ok: false, error: "invalid" });
  });
  it("rejects a wrong password and an unknown user the same way", async () => {
    expect(await login(ctx.db, "owner", "nope-nope-nope")).toEqual({ ok: false, error: "invalid" });
    expect(await login(ctx.db, "ghost", "nope-nope-nope")).toEqual({ ok: false, error: "invalid" });
  });
  it("blocks after 5 failures, even with the right password", async () => {
    const t = new Date("2026-12-18T10:00:00Z");
    for (let i = 0; i < 5; i++) await login(ctx.db, "owner", "bad-bad-bad-bad", new Date(t.getTime() + i * 1000));
    const r = await login(ctx.db, "owner", PASS, new Date(t.getTime() + 60_000));
    expect(r).toEqual({ ok: false, error: "blocked" });
  });
  it("allows login again after 15 minutes", async () => {
    const later = new Date("2026-12-18T10:20:00Z");
    expect((await login(ctx.db, "owner", PASS, later)).ok).toBe(true);
  });
});
