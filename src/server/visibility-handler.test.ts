import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { upsertProduct } from "./catalog";
import { createTestDb } from "./test-db";
import { handleVisibility } from "./visibility-handler";

let ctx: Awaited<ReturnType<typeof createTestDb>>;
let id: string;
beforeAll(async () => {
  ctx = await createTestDb();
  id = (await upsertProduct(ctx.db, {
    source: "noon", sourceId: "V1", title: "حقيبة", category: "women", priceEgp: 500,
  })).id;
});
afterAll(async () => { await ctx.close(); });

describe("handleVisibility", () => {
  it("rejects when not logged in and changes nothing", async () => {
    const r = await handleVisibility(ctx.db, null, id, { visible: false });
    expect(r.status).toBe(401);
    expect((await ctx.db.product.findUnique({ where: { id } }))?.visible).toBe(true);
  });
  it("hides for an admin", async () => {
    const r = await handleVisibility(ctx.db, "admin1", id, { visible: false });
    expect(r.status).toBe(200);
    expect((await ctx.db.product.findUnique({ where: { id } }))?.visible).toBe(false);
  });
  it("404 for unknown id, 400 for bad body", async () => {
    expect((await handleVisibility(ctx.db, "admin1", "nope", { visible: true })).status).toBe(404);
    expect((await handleVisibility(ctx.db, "admin1", id, {})).status).toBe(400);
  });
});
